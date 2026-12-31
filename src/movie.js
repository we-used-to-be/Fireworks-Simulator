import {AudioSample,AudioSampleSource,CanvasSource,Output,Quality,StreamTarget,
  WebMOutputFormat,canEncodeVideo,canEncodeAudio} from 'mediabunny'

const fps=30,sampleRate=48000

// Large clips never need a second, contiguous copy of the finished file.
// Keep seekable pages so the muxer can patch cluster sizes and the index.
export function moviePages(size=4*1024*1024){
  const pages=[]
  return {
    size,
    write(data,position){
      for(let i=0;i<data.length;){
        const index=Math.floor((position+i)/size),at=(position+i)%size
        const n=Math.min(size-at,data.length-i),chunk=data.subarray(i,i+n)
        const previous=pages[index]
        if(at>(previous?.size??0))throw Error('视频分段写入失败')
        pages[index]=previous?new Blob([previous.slice(0,at),chunk,previous.slice(at+n)]):new Blob([chunk])
        i+=n
      }
    },
    file:()=>new Blob(pages,{type:'video/webm'})
  }
}

async function videoSettings(width,height){
  if(!globalThis.VideoEncoder||!globalThis.VideoFrame)throw Error('此浏览器不支持逐帧视频导出，请使用新版 Chrome 或 Edge')
  const quality=new Quality({bitrate:Math.max(6000000,width*height*4)})
  const large=width*height>3000000
  // Avoid software VP9's large first-frame allocation on integrated GPUs.
  for(const codec of large?['vp8']:['vp9','vp8']){
    const settings={quality,latencyMode:large?'realtime':'quality',hardwareAcceleration:'prefer-software'}
    if(await canEncodeVideo(codec,{...settings,width,height,frameRate:fps}))return {codec,...settings}
  }
  throw Error('当前设备不支持此分辨率的视频编码，请尝试降低分辨率')
}

function audioBlock({pcm,offset},start,count,end){
  const data=new Float32Array(count*2)
  for(let c=0;c<2;c++){
    const channel=data.subarray(c*count,(c+1)*count)
    pcm.copyFromChannel(channel,c,offset+start)
    // Fade the last 20 ms so a cut through an echo or a track is click-free.
    for(let j=Math.max(0,end-start-960);j<count;j++)channel[j]*=(end-start-j-1)/960
  }
  return new AudioSample({format:'f32-planar',numberOfChannels:2,sampleRate,timestamp:start/sampleRate,data})
}

// Use frame indices rather than wall time. Both sources apply back-pressure
// when encoding falls behind, without altering the timestamps or show clock.
export async function encodeMovie({canvas,seconds,draw,mix,signal,progress,metadata}){
  const frames=Math.round(seconds*fps),duration=frames/fps
  // Opus packets span 960 samples at 48 kHz, including the encoder's
  // pre-skip. Leave 10 ms inside the last packet for encoder padding.
  const audioEnd=Math.floor(frames*sampleRate/fps/960)*960-480
  const settings=await videoSettings(canvas.width,canvas.height)
  const quality=new Quality({bitrate:160000})
  if(mix&&(!globalThis.AudioEncoder||!await canEncodeAudio('opus',{numberOfChannels:2,sampleRate,quality})))
    throw Error('此浏览器不支持 Opus 编码，可选择无声视频')
  signal.throwIfAborted()
  const sound=mix?await mix(duration):null
  signal.throwIfAborted()
  const pages=moviePages()
  const stream=new WritableStream({write({data,position}){pages.write(data,position)}})
  const target=new StreamTarget(stream,{chunked:true,chunkSize:pages.size})
  const output=new Output({format:new WebMOutputFormat(),target})
  let encoded=0
  const video=new CanvasSource(canvas,{...settings,keyFrameInterval:2,onEncodedPacket(){encoded++}})
  const audio=sound?new AudioSampleSource({codec:'opus',quality}):null
  output.addVideoTrack(video,{frameRate:fps})
  if(audio)output.addAudioTrack(audio)
  if(metadata)output.setMetadataTags(metadata)
  try{
    await output.start()
    for(let i=0;i<frames;i++){
      signal.throwIfAborted()
      draw(i/fps,duration)
      await video.add(i/fps,1/fps)
      if(audio){
        const start=i*sampleRate/fps
        const block=audioBlock(sound,start,Math.min(sampleRate/fps,audioEnd-start),audioEnd)
        try{await audio.add(block)}finally{block.close()}
      }
      if(i%3===0){
        progress((i+1)/frames)
        await new Promise(resolve=>setTimeout(resolve,0))
      }
    }
    signal.throwIfAborted()
    await output.finalize()
    signal.throwIfAborted()
    if(encoded!==frames)throw Error('编码器丢帧，未保存不完整的视频。请尝试降低分辨率')
    progress(1)
    return pages.file()
  }finally{
    if(output.state==='started')await output.cancel()
  }
}
