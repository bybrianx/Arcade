// Orthographic inverse projection, sampled directly at display resolution.
function makeRenderer(surface){
 const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)return null
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 void main(){
 vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(v,0.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform sampler2D earthMap,political;
 uniform vec3 sphere,rotation;
 uniform bool borders;
 out vec4 color;
 void main(){
 vec2 p=(gl_FragCoord.xy-sphere.xy)/sphere.z;
 float q=1.-dot(p,p);
 if(q<0.) discard;
 float v=sqrt(q);
 float u=atan(p.x,v*rotation.y-p.y*rotation.z);
 float b=asin(clamp(p.y*rotation.y+v*rotation.z,-1.,1.));
 vec2 uv=vec2(.5+rotation.x+u/6.283185307,.5-b/3.141592654);
 vec3 base=texture(earthMap,uv,-0.65).rgb;
 float edge=pow(1.-v,4.);
 float sea=max(0.,1.-max(base.r,max(base.g,base.b))/.216);
 base=base*(.74+.31*v)+sea*vec3(.024,.188,.302)+edge*vec3(.02,.18,.35);
 if(borders){vec4 overlay=texture(political,uv);overlay.a=min(1.,overlay.a*1.18);base=mix(base,overlay.rgb,overlay.a);}
 color=vec4(base,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const loc=n=>gl.getUniformLocation(program,n)
 const textures=[gl.createTexture(),gl.createTexture()]
 gl.uniform1i(loc('political'),1)
 function upload(unit,src){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,textures[unit])
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
  gl.generateMipmap(gl.TEXTURE_2D)
 }
 upload(1,document.createElement('canvas'))
 return {upload,paint(fast){
  if(surface.width!==canvas.width||surface.height!==canvas.height){surface.width=canvas.width;surface.height=canvas.height}
  const k=surface.width/W,a=lat*Math.PI/180
  gl.viewport(0,0,surface.width,surface.height)
  gl.uniform3f(loc('sphere'),X*k,surface.height-Y*k,R*z*k)
  gl.uniform3f(loc('rotation'),lon/360,Math.cos(a),Math.sin(a))
  gl.uniform1i(loc('borders'),fast?1:0)
  gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)
 }}
}
