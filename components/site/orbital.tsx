"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// Camera-space ray / sphere intersection. Each channel has its own rotation
// so the clouds can drift independently of the night lights.
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D land,lights,weather;
uniform vec2 size,pointer;
uniform float time,day,rotation,wide,digital;

vec2 rotate2(vec2 v,float a){
 float c=cos(a),s=sin(a);
 return mat2(c,-s,s,c)*v;
}
float random(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec2 mapUV(vec3 p){
 return vec2(.5+atan(p.x,p.z)/6.2831853,.5-asin(clamp(p.y,-1.,1.))/3.141593);
}
void main(){
 vec2 scale=vec2(size.x/size.y,1.);
 float small=1.-smoothstep(.68,1.12,scale.x);
 float full=max(wide,small);
 float radius=mix(.418,max(.66,scale.x*1.06),full);
 vec2 centre=mix(vec2(.763*scale.x,.505),vec2(.50*scale.x,.42-radius),full);
 centre+=pointer*vec2(.012,.009)+vec2(0.,day*.095);
 vec2 p=(uv*scale-centre)/radius;
 float d=length(p), edge=(d-1.)*radius;
 vec2 sunDir=normalize(mix(vec2(-.65,.76),vec2(.145,.99),full)+vec2(.03*sin(time*.18)+pointer.x*.04,0.));
 vec2 toSun=(p-sunDir)*radius;
 float dist=length(toSun);
 float glow=exp(-max(0.,edge)*11.);
 vec3 sky=vec3(.014,.029,.072)+vec3(.021,.052,.109)*uv.y;
 vec2 field=uv*size/2.+pointer*5.;
 float star=pow(random(floor(field)),85.)*(1.-smoothstep(.02,.47,length(fract(field)-.5)));
 sky+=star*(.52+.24*sin(time*1.35+field.x))*(1.-day);
 sky+=vec3(.085,.28,.78)*glow*(.27+.63*exp(-2.8*dist));
 sky+=vec3(.04,.14,.43)*day*glow;
 vec3 color=sky;
 if(d<1.){
  vec3 n=vec3(p,sqrt(1.-d*d));
  vec3 geo=n;
  geo.yz=rotate2(geo.yz,mix(.27,-.34,full)+pointer.y*.04);
  geo.xz=rotate2(geo.xz,-rotation-time*.021+pointer.x*.12-day*.32);
  vec2 st=mapUV(geo);
  vec3 rock=texture2D(land,st).rgb;
  vec3 city=texture2D(lights,st).rgb;
  float cloud=texture2D(weather,st+vec2(time*.002,0.)).r;
  vec3 sun=normalize(vec3(sunDir,mix(-2.84,.45,day)));
  float exposure=dot(n,sun);
  float light=smoothstep(-.21,.57,exposure);
  float water=smoothstep(.045,.12,rock.b-rock.r);
  vec3 albedo=mix(rock*vec3(.92,1.05,1.23),vec3(.028,.18,.39),water);
  albedo=mix(albedo,vec3(.92,.95,1.),cloud*.86);
  vec3 night=vec3(.004,.016,.049)+rock*vec3(.045,.084,.16)+cloud*vec3(.032,.068,.129);
  night+=vec3(1.,.67,.32)*max(city.r-.043,0.)*2.55*(1.-cloud*.69);
  color=mix(night,albedo*vec3(.97,.99,1.09),light);
  color+=vec3(1.,.8,.6)*water*pow(max(0.,dot(n,normalize(sun+vec3(0.,0.,1.)))),41.)*.83;
  // A spherical graticule on the technology pages travels with the surface.
  if(digital>.5){
   vec2 grid=abs(fract(st*vec2(24.,12.)+.5)-.5);
   float line=1.-smoothstep(0.,.014,min(grid.x,grid.y));
   float sweep=pow(max(.0,cos(geo.x*8.+time*.76)),14.);
   color=mix(color,color.bgr*vec3(.66,.89,1.42),.70);
   color+=vec3(.3,.68,1.)*(line*.26+sweep*.16)*smoothstep(.04,.5,n.z);
  }
  color+=vec3(.06,.27,.73)*pow(1.-n.z,3.)*(.68+light*.52);
 }
 color+=vec3(.32,.68,1.)*exp(-abs(edge)*285.)*(.33+exp(-dist*3.));
 float flare=exp(-dist*8.)*.59+exp(-dist*42.)*1.34+exp(-abs(toSun.y)*311.-abs(toSun.x)*6.)*.55;
 color+=vec3(1.,.774,.51)*flare;
 color+=vec3(.7,.9,1.)*exp(-dist*90.);
 color+=(random(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(color,1.);
}`;

export function Orbital({
  wide,
  angle,
  digital,
}: {
  wide: boolean;
  angle: number;
  digital: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const direction = useRef(angle);
  useEffect(() => {
    direction.current = angle;
  }, [angle]);
  useEffect(() => {
    const node = canvas.current!;
    const host = node.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    const gl = node.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return;
    const program = gl.createProgram();
    if (!program) return;
    function compile(type: number, source: string) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      gl!.attachShader(program!, shader);
      gl!.deleteShader(shader);
    }
    compile(
      gl.VERTEX_SHADER,
      `attribute vec2 pos;varying vec2 uv;void main(){uv=.5+.5*pos;gl_Position=vec4(pos,0.,1.);}`,
    );
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "pos");
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(position);
    const loc = (name: string) => gl.getUniformLocation(program, name);
    const t = loc("time"),
      day = loc("day"),
      r = loc("rotation"),
      size = loc("size"),
      ptr = loc("pointer");
    gl.uniform1f(loc("wide"), wide ? 1 : 0);
    gl.uniform1f(loc("digital"), digital ? 1 : 0);
    let frame = 0,
      previous = 0,
      elapsed = 0,
      active = false,
      disposed = false,
      loaded = 0,
      dirty = true;
    let current = direction.current,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    const reduced = () =>
      motion.matches ||
      document.documentElement.dataset.acReduceMotion === "true";
    const schedule = () => {
      if (!frame && active && !disposed && loaded === 3 && !document.hidden)
        frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      if (!active || disposed || document.hidden) return;
      const stop = pausedRef.current || reduced();
      if (!dirty && !stop && now - previous < 32) {
        schedule();
        return;
      }
      if (!stop) elapsed += Math.min(60, now - previous) * 0.001;
      previous = now;
      if (dirty) {
        const ratio = Math.min(
          1.55,
          devicePixelRatio,
          Math.sqrt(1700000 / (node.clientWidth * node.clientHeight || 1)),
        );
        node.width = Math.max(1, Math.round(node.clientWidth * ratio));
        node.height = Math.max(1, Math.round(node.clientHeight * ratio));
        gl!.viewport(0, 0, node.width, node.height);
        gl!.uniform2f(size, node.width, node.height);
        dirty = false;
      }
      current += (direction.current - current) * (stop ? 1 : 0.065);
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      gl!.uniform1f(
        day,
        reduced()
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                (-host.getBoundingClientRect().top / host.offsetHeight) * 1.46,
              ),
            ),
      );
      gl!.uniform1f(t, elapsed);
      gl!.uniform1f(r, current);
      gl!.uniform2f(ptr, stop ? 0 : x, stop ? 0 : y);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      if (!node.dataset.ready) node.dataset.ready = "true";
      if (!stop) schedule();
    }
    const textures = ["atmos", "lights", "clouds"].map((key, i) => {
      const texture = gl.createTexture(),
        img = new Image();
      img.onload = () => {
        if (disposed) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          img,
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(loc(["land", "lights", "weather"][i]), i);
        loaded++;
        schedule();
      };
      img.src = "/cinema/" + key + ".webp";
      return texture;
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      }
    };
    const reset = () => {
      tx = ty = 0;
    };
    const lost = () => {
      node.removeAttribute("data-ready");
      active = false;
    };
    const resize = new ResizeObserver(() => {
      dirty = true;
      schedule();
    });
    const intersect = new IntersectionObserver(([e]) => {
      active = e.isIntersecting;
      schedule();
    });
    const settings = new MutationObserver(schedule);
    resize.observe(node);
    intersect.observe(host);
    settings.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ac-reduce-motion"],
    });
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    node.addEventListener("refresh", schedule);
    node.addEventListener("webglcontextlost", lost);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersect.disconnect();
      settings.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
      node.removeEventListener("refresh", schedule);
      node.removeEventListener("webglcontextlost", lost);
      textures.forEach((tex) => gl.deleteTexture(tex));
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
    };
  }, [wide, digital]);
  useEffect(() => {
    pausedRef.current = paused;
    canvas.current?.dispatchEvent(new Event("refresh"));
  }, [paused, angle]);
  return (
    <>
      <canvas ref={canvas} className="orbital" aria-hidden="true" />
      <button
        type="button"
        className="orbit-pause"
        aria-label={paused ? "Play globe animation" : "Pause globe animation"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </>
  );
}
