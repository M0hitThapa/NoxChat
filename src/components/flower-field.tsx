"use client";

import { useEffect, useRef } from "react";

// Sticker-style WebGL flowers that bloom along the pointer

const TRAIL = 40;

const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform float uCell;
uniform vec3  uTrail[${TRAIL}];

const vec3 CYAN  = vec3(0.000,0.706,0.847); // 00b4d8
const vec3 YEL   = vec3(1.000,0.745,0.043); // ffbe0b
const vec3 PINK  = vec3(1.000,0.561,0.671); // ff8fab
const vec3 RED   = vec3(0.816,0.000,0.000); // d00000
const vec3 NAVY  = vec3(0.031,0.239,0.467); // 083d77
const vec3 GREEN = vec3(0.161,0.749,0.071); // 29bf12
const vec3 PLUM  = vec3(0.282,0.012,0.333); // 480355
const vec3 CORAL = vec3(1.000,0.200,0.227); // ff333a
const vec3 CRIM  = vec3(0.851,0.016,0.161); // d90429
const vec3 INK  = vec3(0.07,0.06,0.07);
const vec3 CREAM= vec3(0.97,0.96,0.90);

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float aa(float d){ return 1.0-smoothstep(-0.75,0.75,d); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

vec3 pick(float h){
  float i=floor(h*9.0);
  if(i<1.0) return CYAN;
  if(i<2.0) return YEL;
  if(i<3.0) return PINK;
  if(i<4.0) return RED;
  if(i<5.0) return NAVY;
  if(i<6.0) return GREEN;
  if(i<7.0) return PLUM;
  if(i<8.0) return CORAL;
  return CRIM;
}

float sdHeart(vec2 p){
  p.x=abs(p.x);
  if(p.y+p.x>1.0) return sqrt(dot(p-vec2(0.25,0.75),p-vec2(0.25,0.75)))-sqrt(2.0)/4.0;
  return sqrt(min(dot(p-vec2(0.0,1.0),p-vec2(0.0,1.0)),
                  dot(p-0.5*max(p.x+p.y,0.0),p-0.5*max(p.x+p.y,0.0))))*sign(p.x-p.y);
}

// 0 blob5 · 1 scallop · 2 asterisk · 3 star · 4 sparkle · 5 heart · 6 striped disc
// 7 cloud · 8 smiley · 9 googly eyes · 10 peace · 11 arch window
float shapeD(float sid, vec2 p, float R){
  float len=length(p); float a=atan(p.y,p.x);
  if(sid<1.0) return len-R*(0.72+0.28*cos(5.0*a));
  if(sid<2.0) return len-R*(0.86+0.14*cos(8.0*a));
  if(sid<3.0) return len-R*(0.40+0.60*smoothstep(0.35,0.8,abs(cos(4.0*a))));
  if(sid<4.0) return len-R*(0.56+0.44*abs(cos(4.0*a)));
  if(sid<5.0) return len-R*(0.36+0.64*pow(abs(cos(2.0*a)),1.4));
  if(sid<6.0){ float s=R*1.55; vec2 q=p/s; q.y+=0.5; return sdHeart(q)*s; }
  if(sid<7.0) return len-R;
  if(sid<8.0){
    float d=length(p-vec2(-0.5*R,-0.1*R))-0.45*R;
    d=min(d,length(p-vec2(-0.05*R,0.2*R))-0.62*R);
    d=min(d,length(p-vec2(0.52*R,-0.08*R))-0.46*R);
    return min(d,max(abs(p.x)-0.8*R,abs(p.y+0.2*R)-0.3*R));
  }
  if(sid<9.0) return len-R;
  if(sid<10.0){ vec2 q=vec2(abs(p.x)-0.46*R,p.y); return length(q*vec2(1.0,0.8))-0.55*R; }
  if(sid<11.0) return len-R;
  return p.y>0.1*R ? length(vec2(p.x,p.y-0.1*R))-0.74*R : max(abs(p.x)-0.74*R,-p.y-0.85*R);
}

void main(){
  vec2 frag=gl_FragCoord.xy; vec2 uv=frag/uRes;
  vec3 bg=mix(vec3(0.737,0.733,0.690),vec3(0.894,0.886,0.827),smoothstep(0.0,1.0,uv.y));
  bg*=mix(0.93,1.0,smoothstep(1.15,0.25,length(uv-0.5)));

  vec2 cell=floor(frag/uCell); vec2 center=(cell+0.5)*uCell;
  float infl=0.0; float reach=uCell*4.6;
  for(int i=0;i<${TRAIL};i++){ vec3 t=uTrail[i]; vec2 d=center-t.xy; infl=max(infl,exp(-dot(d,d)/(reach*reach))*t.z); }

  float h=hash(cell), h2=hash(cell+7.7), h3=hash(cell+19.3);
  float stray=step(0.992,h3);
  float t=max(smoothstep(0.04,0.85,infl),stray*0.55);
  float k=smoothstep(0.15,0.65,t);
  float det=smoothstep(0.55,0.9,t);

  float sid=floor(h2*12.0);
  float R=mix(uCell*0.06,uCell*0.36*(0.94+0.12*h3),t);

  // radial shapes spin slowly, icon shapes just wobble
  bool radial = sid<5.0;
  float ra = radial ? h*6.2831+uTime*(0.10+h2*0.25)*t : 0.3*sin(uTime*0.4+h*6.0);
  mat2 M=rot(ra);

  vec2 p=frag-center;
  vec2 off=vec2(0.05,-0.065)*uCell*k;               // hard sticker shadow, down-right
  vec2 pr=M*p;
  float dShape=shapeD(sid,pr,R);
  float d=mix(length(p)-R,dShape,k);
  float dSh=mix(length(p)-R,shapeD(sid,M*(p-off),R),k);
  float w=uCell*0.045*k;                              // outline thickness

  // base fill per shape
  vec3 fill=pick(h);
  if(sid>=5.0&&sid<6.0) fill=PINK;
  else if(sid>=6.0&&sid<7.0) fill=PINK;
  else if(sid>=7.0&&sid<8.0) fill=CYAN;
  else if(sid>=8.0&&sid<9.0) fill=YEL;
  else if(sid>=9.0&&sid<10.0) fill=vec3(1.0);
  else if(sid>=10.0&&sid<11.0) fill=NAVY;
  else if(sid>=11.0) fill=RED;

  if(sid>=6.0&&sid<7.0){                              // diagonal stripes
    fill=mix(fill,CRIM,step(0.5,fract((pr.x+pr.y)/(R*0.62)))*det);
  } else if(sid>=8.0&&sid<9.0){                       // smiley
    fill=mix(fill,PINK,aa(length(vec2(abs(pr.x)-0.55*R,pr.y+0.2*R)*vec2(1.0,1.3))-0.18*R)*det);
    fill=mix(fill,vec3(1.0),aa(length(vec2(abs(pr.x)-0.33*R,(pr.y-0.2*R)*0.72))-0.24*R)*det);
    fill=mix(fill,INK,aa(length(vec2(abs(pr.x)-0.30*R,pr.y-0.17*R))-0.10*R)*det);
    float sm=aa(abs(length(pr)-0.45*R)-0.05*R)*step(pr.y,-0.18*R);
    fill=mix(fill,INK,sm*det);
  } else if(sid>=9.0&&sid<10.0){                      // googly eyes
    fill=mix(fill,INK,aa(length(vec2(abs(pr.x)-0.38*R,(pr.y+0.04*R)*0.75))-0.26*R)*det);
  } else if(sid>=10.0&&sid<11.0){                     // peace sign
    float lr=length(pr);
    float ring=aa(abs(lr-0.62*R)-0.07*R);
    float vbar=aa(max(abs(pr.x)-0.07*R,abs(pr.y)-0.62*R));
    float dia=aa(abs(abs(pr.x)+pr.y)*0.707-0.06*R)*step(pr.y,0.0)*step(lr,0.62*R);
    fill=mix(fill,CREAM,max(ring,max(vbar,dia))*det);
  } else if(sid>=11.0){                               // arch window with grid
    float inner=aa(shapeD(11.0,pr,R*0.66));
    float g=max(step(0.86,fract(pr.x/(R*0.26))),step(0.86,fract(pr.y/(R*0.26))));
    fill=mix(fill,mix(YEL,RED,g),inner*det);
  }

  float vis=mix(0.14,1.0,smoothstep(0.0,0.3,max(infl,stray*0.8)));

  vec3 o=bg;
  o=mix(o,INK,aa(dSh)*k*vis);                         // shadow
  o=mix(o,INK,aa(d)*vis);                             // outline
  o=mix(o,fill,aa(d+w)*vis);                          // colour

  o+=(hash(frag+fract(uTime)*91.7)-0.5)*0.035;
  gl_FragColor=vec4(o,1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s));
  }
  return s;
}

export function FlowerField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]), // one oversized triangle
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uCell = gl.getUniformLocation(prog, "uCell");
    const uTrail = gl.getUniformLocation(prog, "uTrail");

    let dpr = 1;
    let w = 0;
    let h = 0;

    // pointer + trail state (CSS px, origin top-left)
    const target = { x: 0, y: 0 };
    const head = { x: 0, y: 0 };
    const history: { x: number; y: number }[] = [];
    const trailData = new Float32Array(TRAIL * 3);

    let hovering = false;
    let presence = 0; // 0 = at rest, 1 = fully bloomed
    let time = 0; // only advances while animating
    let raf = 0;
    let frame = 0;

    const draw = () => {
      for (let i = 0; i < TRAIL; i++) {
        const p = history[i] ?? history[history.length - 1] ?? head;
        const strength = history[i] ? Math.pow(1 - i / TRAIL, 1.4) : 0;
        trailData[i * 3] = p.x * dpr;
        trailData[i * 3 + 1] = (h - p.y) * dpr; // flip Y for GL
        trailData[i * 3 + 2] = strength * presence;
      }

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uCell, 28 * dpr);
      gl.uniform3fv(uTrail, trailData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let last = 0;
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      time += dt;
      presence = Math.max(0, Math.min(1, presence + (hovering ? dt : -dt) * 2));

      head.x += (target.x - head.x) * 0.07;
      head.y += (target.y - head.y) * 0.07;

      if (frame++ % 3 === 0) {
        history.unshift({ x: head.x, y: head.y });
        if (history.length > TRAIL) history.pop();
      }

      draw();

      // stop the loop once the pointer has left and the flowers have faded
      raf = hovering || presence > 0 ? requestAnimationFrame(tick) : 0;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw(); // resizing clears the canvas
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
      hovering = true;
      if (!raf) {
        // start from the pointer, not from where it last left
        head.x = target.x;
        head.y = target.y;
        history.length = 0;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const onLeave = () => {
      hovering = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("blur", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="fixed inset-0 -z-10 block h-full w-full"
    />
  );
}
