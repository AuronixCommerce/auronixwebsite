// Three perspective-projected glass plates. Only draw on input, resize and entrance.
const vertex = `
attribute vec2 corner;
uniform vec2 tilt;
uniform float layer, progress, enter, aspect;
varying vec2 uv;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  uv = corner;
  float spread=1.+.65*progress;
  vec3 v=vec3(corner*vec2(.595,.394),0.);
  v.yz=turn(-.13+tilt.y*.24+progress*.12)*v.yz;
  v.xz=turn(.44+tilt.x*.33-progress*.32)*v.xz;
  v.xy=turn(.13+layer*.087+tilt.x*.08-progress*.08)*v.xy;
  v.z+=layer*.23;
  v.xy+=vec2(.135*layer*spread,.145*layer*spread);
  v.y-=(1.-enter)*(.35+.16*layer);
  float w=1.-v.z*.34;
  gl_Position=vec4(v.x,v.y*aspect,0.,w);
}`;
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D landscape, printMap;
uniform vec2 resolution, tilt;
uniform vec4 view;
uniform float progress, layer, enter;
void main(){
  vec2 point=uv*vec2(1.,.662);
  vec2 q=abs(point)-vec2(.897,.559);
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.087;
  float aa=3./resolution.x;
  float mask=1.-smoothstep(-aa,aa,d);
  if(mask<.001)discard;
  vec2 normal=normalize(max(q,0.)+.00001)*sign(point);
  float bevel=smoothstep(-.071,.0,d);
  vec2 pixel=gl_FragCoord.xy/resolution;
  vec2 base=view.xy+pixel*view.zw;
  vec2 offset=(vec2(.02,-.055)+tilt*.028-point*.05+normal*bevel*.105);
  vec3 refracted=texture2D(landscape,base+offset,1.7).rgb;
  float sheen=dot(uv,vec2(.71,.43))+tilt.x*.34+progress*.52+(1.-enter)*1.4;
  float shine=pow(max(0.,1.-abs(sheen-.35)),9.)*.25;
  vec3 ice=mix(vec3(.058,.155,.334),vec3(.56,.735,.94),.38+.29*uv.y+.13*uv.x);
  vec3 color=mix(refracted*(.62+.36*progress),ice,.48);
  color+=vec3(.8,.91,1.)*(shine+.10*max(0.,uv.y)+.07*layer);
  color+=.085*smoothstep(.21,.218,sheen);
  float rim=1.-smoothstep(.002,.013+aa,abs(d+.013));
  float light=.58+.36*sin(uv.y*5.+uv.x*3.+tilt.x*2.);
  color+=vec3(.65,.86,1.)*(rim*light+bevel*.28);
  float printAlpha=texture2D(printMap,uv*.5+.5).a;
  if(layer>.5)color=mix(color,vec3(.97,.989,1.),printAlpha);
  gl_FragColor=vec4(color,mask*(.79+layer*.085+rim*.12)*enter);
}`;
export function mountGlass(canvas: HTMLCanvasElement, photo: HTMLImageElement) {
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
  const lettering = document.createElement("canvas");
  lettering.width = 1024;
  lettering.height = 512;
  const pen = lettering.getContext("2d");
  if (!pen) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    return null;
  }
  pen.scale(1, 512 / 678);
  pen.fillStyle = "white";
  pen.strokeStyle = "white";
  pen.lineWidth = 51;
  pen.beginPath();
  pen.arc(512, 282, 89, 0, Math.PI * 2);
  pen.stroke();
  pen.font = "bold 55px Arial, sans-serif";
  pen.textAlign = "center";
  pen.fillText("AURONIX", 512, 484);
  pen.font = "500 20px Arial, sans-serif";
  pen.fillText("C O M M E R C E   L L C", 512, 520);
  pen.lineWidth = 2;
  for (let i = 0; i < 75; i++) {
    pen.fillRect(65 + i * 4.3, 608, 1.7, i % 5 === 0 ? 15 : 8);
  }
  pen.textAlign = "right";
  pen.font = "500 20px Arial, sans-serif";
  pen.fillText("F L O R I D A    /    U S A", 956, 622);
  pen.textAlign = "left";
  pen.fillText("01   /   03", 66, 76);
  for (let i = 0; i < 3; i++) {
    pen.beginPath();
    pen.moveTo(896 + i * 16, 76);
    pen.lineTo(910 + i * 16, 50);
    pen.stroke();
  }
  const loc = (n: string) => gl.getUniformLocation(program, n);
  const textures = [photo, lettering].map((img, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Resample the photo to a power-of-two texture for WebGL 1 mip filtering.
    const tmp = document.createElement("canvas");
    tmp.width = 2048;
    tmp.height = 1024;
    if (!i) tmp.getContext("2d")!.drawImage(img, 0, 0, tmp.width, tmp.height);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      i ? img : tmp,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.uniform1i(loc(i ? "printMap" : "landscape"), i);
    return tex;
  });
  const size = loc("resolution"),
    view = loc("view"),
    tilt = loc("tilt"),
    aspect = loc("aspect"),
    layer = loc("layer"),
    progress = loc("progress"),
    enter = loc("enter");
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  return {
    resize() {
      const box = canvas.getBoundingClientRect(),
        frame = photo.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const density = Math.min(devicePixelRatio, 1.65, 1150 / box.width);
      canvas.width = Math.round(box.width * density);
      canvas.height = Math.round(box.height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(aspect, box.width / box.height);
      const zoom = Math.max(
        frame.width / photo.naturalWidth,
        frame.height / photo.naturalHeight,
      );
      const w = photo.naturalWidth * zoom,
        h = photo.naturalHeight * zoom;
      gl.uniform4f(
        view,
        ((w - frame.width) / 2 + box.left - frame.left) / w,
        ((h - frame.height) / 2 + frame.bottom - box.bottom) / h,
        box.width / w,
        box.height / h,
      );
    },
    render(x: number, y: number, day: number, t: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(tilt, x, y);
      gl.uniform1f(progress, day);
      for (let i = -1; i <= 1; i++) {
        gl.uniform1f(layer, i);
        gl.uniform1f(
          enter,
          1 -
            Math.pow(1 - Math.min(1, Math.max(0, t * 1.4 - (i + 1) * 0.2)), 3),
        );
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
    dispose() {
      textures.forEach((tex) => gl.deleteTexture(tex));
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}
