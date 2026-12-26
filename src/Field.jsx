import { useEffect, useRef } from 'react'
// Three folds of light. Normalized coordinates keep the crest on the right at every ratio.
const fragment = `precision highp float;
uniform float time; uniform vec2 dims;
float g(float x,float y){return exp(-x*x-y*y);}
void main(){
 vec2 p=gl_FragCoord.xy/dims;
 float t=time*.18,x=p.x,y=1.-p.y,k=sin(t),j=cos(t*.72);
 float s=.51+.13*y+.22*y*y*y+.065*k+.058*j*y;
 float a=x-s;
 float b=y-(.22+.34*x+.75*x*x-.1*k);
 float c=y-(.65+.18*x+.66*x*x-.08*k);
 vec3 blue=vec3(.035,.110,.75), mid=vec3(.067,.247,.92), navy=vec3(.003,.005,.068),cyan=vec3(.44,.77,1.);
 float hit=.72*g((x-.6)/.28,y/.42)+.64*g((x+.1)/.23,b/.17)+.56*g((x-.32)/.3,c/.32);
 vec3 col=mix(blue,navy,min(1.,hit));
 col=mix(col,mid,.5*smoothstep(.15,.82,y));
 col+=vec3(.027,.071,.046)*(exp(-abs(b)*15.)+exp(-abs(c)*15.));
 col-=vec3(.035,.086,.12)*exp(-abs(a)*20.);
 float light=clamp(.02+y*y*y+.35*g((x-.38)/.23,(c-.066)/.14)-.4*g(a/.17,(y-.98)/.19),0.,1.);
 col=mix(col,cyan,light);
 col-=vec3(.027,.069,.068)*g(b/.012,(y-.59)/.36);
 vec3 right=mix(vec3(0.,0.,.041),blue,smoothstep(0.,.46,a+.14*y));
 right=mix(right,cyan,smoothstep(.48,1.04,y+.10*sin(t+x*7.)));
 right*=1.-.59*g(a/.26,(y-.5-.124*k)/.081);
 col=mix(col,right,smoothstep(-.006,.01,a));
 float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))-.5;
 gl_FragColor=vec4(col+.026*n,1.);
}
`
export default function Field() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true })
    if (!gl) return
    const program = gl.createProgram()
    function shader(type, src) {
      const obj = gl.createShader(type)
      gl.shaderSource(obj, src)
      gl.compileShader(obj)
      gl.attachShader(program, obj)
      gl.deleteShader(obj)
    }
    shader(gl.VERTEX_SHADER, 'attribute vec2 v; void main(){gl_Position=vec4(v,0.,1.);}')
    shader(gl.FRAGMENT_SHADER, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    let buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    let attr = gl.getAttribLocation(program, 'v')
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
    const time = gl.getUniformLocation(program, 'time'),
      dims = gl.getUniformLocation(program, 'dims')
    let id = 0,
      shown = true,
      elapsed = 0,
      last = 0
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function draw() {
      gl.uniform1f(time, elapsed)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      canvas.style.opacity = 1
    }
    function resize() {
      let scale = Math.min(1.4, devicePixelRatio, 1720 / Math.max(1, canvas.clientWidth))
      canvas.width = Math.round(canvas.clientWidth * scale)
      canvas.height = Math.round(canvas.clientHeight * scale)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(dims, canvas.width, canvas.height)
      draw()
    }
    function frame(t) {
      if (t - last > 40) {
        elapsed += Math.min(t - last, 100) / 1000
        last = t
        draw()
      }
      id = requestAnimationFrame(frame)
    }
    function sync() {
      cancelAnimationFrame(id)
      if (shown && !document.hidden && !media.matches) {
        last = performance.now()
        id = requestAnimationFrame(frame)
      } else if (media.matches) {
        elapsed = 0
        draw()
      }
    }
    const ro = new ResizeObserver(resize),
      io = new IntersectionObserver(([entry]) => {
        shown = entry.isIntersecting
        sync()
      })
    resize()
    ro.observe(canvas)
    io.observe(canvas)
    media.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      ro.disconnect()
      io.disconnect()
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      cancelAnimationFrame(id)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
    }
  }, [])
  return (
    <div className="field" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
