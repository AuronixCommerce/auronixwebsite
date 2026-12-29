// Each refracting surface follows a real, focusable link. The anchors remain
// readable and interactive if the driver refuses a context or is suspended.
const vertex = `
attribute vec2 corner;
uniform vec2 size, angles;
uniform vec4 rect;
varying vec2 uv;
void main() {
 uv = corner;
 vec2 p = corner * rect.zw * .5;
 float z = -p.x*sin(angles.x);
 vec3 local=vec3(p.x*cos(angles.x),p.y*cos(angles.y)-z*sin(angles.y),p.y*sin(angles.y)+z*cos(angles.y));
 float w=1.-local.z/900.;
 gl_Position=vec4((rect.xy/size*2.-1.)*w + local.xy/size*2.,0.,w);
}`;
const fragment = `
precision highp float;
uniform sampler2D landscape;
uniform vec2 tilt, size;
uniform vec4 rect,view;
uniform float progress,hover,number,enter;
varying vec2 uv;
void main(){
 vec2 halfSize=rect.zw*.5;
 float radius=min(22.,halfSize.y*.5);
 vec2 q=abs(uv)*halfSize-halfSize+radius+1.;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
 float edge=1.-smoothstep(-.8,.3,d);
 if(edge<.001) discard;
 vec2 normal=normalize(max(q,0.)+vec2(.001))*sign(uv);
 float bevel=smoothstep(-8.,.0,d);
 vec2 base=view.xy+(gl_FragCoord.xy/size)*view.zw;
 vec2 warp=tilt*.024+vec2(.014,-.044)-uv*vec2(.03,.01)+normal*bevel*.11;
 vec3 background=texture2D(landscape,base+warp,2.3).rgb;
 float sheen=dot(uv,vec2(.79,.23))+.3*tilt.x+.42*progress-.2*number+.35*hover+(1.-enter)*1.4;
 float shine=pow(max(0.,1.-abs(sheen-.44)),7.)*.115;
 vec3 ice=mix(vec3(.034,.092,.205),vec3(.31,.52,.82),.28+.16*uv.y+.09*uv.x);
 vec3 color=mix(background*(.31+.15*progress),ice,.66);
 color+=vec3(.69,.84,1.)*(shine+.05*max(0.,uv.y)+.09*hover+.026*smoothstep(.29,.3,sheen));
 float rim=1.-smoothstep(.0,1.4,abs(d+1.1));
 float light=.40+.25*sin(uv.y*5.+uv.x*3.+tilt.x*2.);
 color+=vec3(.65,.86,1.)*(rim*light+bevel*.26);
 gl_FragColor=vec4(color,min(1.,.86+rim*.14)*edge*enter);
}`;
export function mountGlass(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  cards: HTMLElement[],
) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  function compile(kind: number, src: string) {
    const shader = gl!.createShader(kind);
    if (!shader) return false;
    gl!.shaderSource(shader, src);
    gl!.compileShader(shader);
    const ok = gl!.getShaderParameter(shader, gl!.COMPILE_STATUS);
    if (ok) gl!.attachShader(program!, shader);
    gl!.deleteShader(shader);
    return ok;
  }
  if (
    !compile(gl.VERTEX_SHADER, vertex) ||
    !compile(gl.FRAGMENT_SHADER, fragment)
  ) {
    gl.deleteProgram(program);
    return null;
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const tmp = document.createElement("canvas");
  tmp.width = 1024;
  tmp.height = 1024;
  const ctx = tmp.getContext("2d");
  if (!ctx) {
    gl.deleteTexture(tex);
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    return null;
  }
  ctx.drawImage(photo, 0, 0, tmp.width, tmp.height);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tmp);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const size = loc("size"),
    rect = loc("rect"),
    view = loc("view"),
    angles = loc("angles"),
    tilt = loc("tilt"),
    enter = loc("enter"),
    progress = loc("progress"),
    hover = loc("hover"),
    number = loc("number");
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  let boxes: number[][] = [];
  return {
    resize() {
      const bounds = canvas.getBoundingClientRect(),
        frame = photo.getBoundingClientRect();
      const { width, height } = bounds;
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio, 1.75, 1080 / width);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);
      const zoom = Math.max(
        frame.width / photo.naturalWidth,
        frame.height / photo.naturalHeight,
      );
      const w = photo.naturalWidth * zoom,
        h = photo.naturalHeight * zoom;
      gl.uniform4f(
        view,
        ((w - frame.width) / 2 + bounds.left - frame.left) / w,
        ((h - frame.height) / 2 + frame.bottom - bounds.bottom) / h,
        width / w,
        height / h,
      );
      boxes = cards.map((c) => [
        c.offsetLeft + c.offsetWidth / 2,
        height - c.offsetTop - c.offsetHeight / 2,
        c.offsetWidth,
        c.offsetHeight,
      ]);
    },
    render(x: number, y: number, day: number, t: number, focus: number[]) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(tilt, x, y);
      gl.uniform1f(progress, day);
      boxes.forEach(([cx, cy, w, h], i) => {
        const lift = focus[i];
        const entering =
          1 - Math.pow(1 - Math.min(1, Math.max(0, t * 1.45 - i * 0.225)), 3);
        const bend = (0.055 + 0.06 * x - 0.04 * day) * (1 - lift);
        const cross = 0.05 * y * (1 - lift);
        gl.uniform2f(angles, bend, cross);
        gl.uniform4f(rect, cx + lift * 6, cy + lift * 3, w, h);
        gl.uniform1f(hover, lift);
        gl.uniform1f(number, i);
        gl.uniform1f(enter, entering);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}
