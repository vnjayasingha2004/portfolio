const noise = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

const finish = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;

export const skyFragment = /* glsl */ `
uniform vec3 uHorizon,uMid,uZenith,uSunCol,uSunDir;
uniform float uSize,uStars,uTime,uUnder,uDepth;
varying vec3 vDir;
${noise}
void main(){
  vec3 d=normalize(vDir);
  vec3 c;
  if(uUnder>.5){
    float up=d.y*.5+.5;
    vec3 top=mix(vec3(.05,.36,.40),vec3(.02,.13,.19),uDepth);
    vec3 low=mix(vec3(.006,.07,.10),vec3(.002,.018,.034),uDepth);
    c=mix(low,top,smoothstep(.22,.95,up));
    float az=atan(d.x,-d.z);
    float beam=vnoise(vec2(az*9.+uTime*.05,uTime*.09))*vnoise(vec2(az*23.-uTime*.07,3.));
    c+=vec3(.22,.42,.38)*pow(beam,1.6)*smoothstep(-.05,.75,d.y)*(1.-uDepth*.75);
  }else{
    float h=max(d.y,0.);
    c=mix(uHorizon,uMid,smoothstep(0.,.17,h));
    c=mix(c,uZenith,smoothstep(.08,.44,h));
    float s=max(dot(d,uSunDir),0.);
    c+=uSunCol*(pow(s,14.)*.10+pow(s,160.)*.28)*(1.-uStars*.8);
    vec2 cp=vec2(d.x/(h+.09)*.8,1.6/(h+.09)*.42);
    float cl=smoothstep(.52,.86,fbm(cp*vec2(.7,1.5)+vec2(uTime*.008,0.)));
    cl*=smoothstep(.015,.1,h)*(1.-smoothstep(.34,.6,h));
    vec3 lit=mix(uMid,uSunCol,.45+.4*pow(s,6.));
    c=mix(c,lit,cl*mix(.55,.10,uStars));
    if(uStars>.01){
      vec2 g=vec2(atan(d.x,-d.z)*70.,d.y*80.);vec2 id=floor(g);float r=hash(id);
      vec2 o=vec2(hash(id+3.1),hash(id+7.7))*.7+.15;
      float st=smoothstep(.10*r,0.,length(fract(g)-o))*step(.93,r);
      c+=st*uStars*smoothstep(.04,.2,d.y)*(.55+.45*sin(uTime*1.4+r*90.))*vec3(.9,.96,1.);
    }
    float edge=cos(uSize);
    float aa=fwidth(s)+.00002;
    float disc=smoothstep(edge-aa,edge+aa,s)*(1.-cl*.35);
    c=mix(c,uSunCol*1.12,disc);
  }
  c+=(hash(gl_FragCoord.xy)-.5)/200.;
  gl_FragColor=vec4(c,1.);
  ${finish}
}
`;

export const seaVertex = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUvP;varying vec3 vWorld;
void main(){vUvP=textureMatrix*vec4(position,1.);vWorld=(modelMatrix*vec4(position,1.)).xyz;
gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;

export const seaFragment = /* glsl */ `
uniform sampler2D tDiffuse;uniform vec3 color;
uniform vec3 uHorizon,uSunCol,uSunDir,uSea;
uniform float uTime,uNight,uKey;
uniform vec4 uRipple[12];uniform vec4 uBoat;
varying vec4 vUvP;varying vec3 vWorld;
${noise}
vec2 slope(vec2 p,float t,float fade){
  vec2 g=vec2(0.);
  g+=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*.34+t*.9)*.05;
  g+=vec2(-.45,.89)*cos(dot(p,vec2(-.45,.89))*.62+t*1.25)*.045;
  g+=vec2(.96,-.28)*cos(dot(p,vec2(.96,-.28))*1.17+t*1.7)*.035*fade;
  float e=.12;vec2 q=p*.9+vec2(t*.22,t*.31);vec2 q2=p*2.3-vec2(t*.4,t*.17);
  float n=vnoise(q),m=vnoise(q2);
  g+=vec2(vnoise(q+vec2(e,0.))-n,vnoise(q+vec2(0.,e))-n)/e*.075;
  g+=vec2(vnoise(q2+vec2(e,0.))-m,vnoise(q2+vec2(0.,e))-m)/e*.05*fade;
  return g;
}
void main(){
  vec3 toCam=cameraPosition-vWorld;float dist=length(toCam);vec3 V=toCam/dist;
  vec2 p=vWorld.xz;float fade=1./(1.+dist*.045);
  vec2 g=slope(p,uTime,fade)*mix(.32,1.,fade);
  float glow=0.;
  for(int i=0;i<12;i++){
    vec4 r=uRipple[i];float age=uTime-r.z;
    if(r.w<=0.||age<0.||age>4.5)continue;
    vec2 d=p-r.xy;float l=length(d)+.001;float front=age*3.4;
    float ring=exp(-pow((l-front)*.85,2.))*exp(-age*1.05)*r.w;
    g+=d/l*cos((l-front)*3.2)*ring*.55;glow+=ring;
  }
  // wake that trails the boat
  vec2 b=p-uBoat.xy;float cs=cos(uBoat.z),sn=sin(uBoat.z);
  vec2 bl=vec2(b.x*cs-b.y*sn,b.x*sn+b.y*cs);
  float back=max(bl.y-1.5,0.);float arm=abs(abs(bl.x)-back*.24-.25);
  float wake=exp(-arm*arm*7.)*exp(-back*.13)*step(.01,back)*uBoat.w;
  wake*=.45+.75*vnoise(p*3.+uTime*.7);
  g+=vec2(wake*.12);
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float ndv=max(dot(N,V),0.);
  float F=.10+.90*pow(1.-ndv,3.4);
  vec4 uvp=vUvP;uvp.xy+=N.xz*vec2(1.,1.9)*min(dist,46.)*.085*mix(1.,.5,smoothstep(20.,140.,dist));
  vec3 refl=texture2DProj(tDiffuse,uvp).rgb;
  float lift=smoothstep(-.09,.16,g.x+g.y);
  vec3 body=mix(uSea*.62,uSea*1.28,lift);
  vec3 c=mix(body,refl,clamp(F,0.,1.));
  vec3 H=normalize(V+uSunDir);
  float sp=pow(max(dot(N,H),0.),420.)*2.4+pow(max(dot(N,H),0.),90.)*.14;
  c+=uSunCol*sp*mix(1.,.6,uNight)*uKey;
  vec3 bio=vec3(.10,.85,.80);
  c+=mix(vec3(.8)*wake*.55,bio*wake*1.5,uNight);
  c+=bio*glow*uNight*.55*(.5+vnoise(p*5.));
  c=mix(c,uHorizon,smoothstep(120.,620.,dist)*.82);
  c+=color*0.;
  gl_FragColor=vec4(c,1.);
  ${finish}
}
`;

/** The surface seen from below. */
export const ceilingFragment = /* glsl */ `
uniform float uTime,uDepth;varying vec3 vWorld;
${noise}
void main(){
  vec2 p=vWorld.xz*.22;float t=uTime*.35;
  vec2 w=vec2(vnoise(p*1.3+t),vnoise(p*1.3-t+9.));
  float a=abs(vnoise(p*2.+w*1.6+t*.6)-.5)*2.;float b=abs(vnoise(p*3.7-w*1.3-t*.5)-.5)*2.;
  float net=pow(1.-min(a,1.),7.)+pow(1.-min(b,1.),9.)*.6;
  float dist=length(cameraPosition-vWorld);
  vec3 deep=mix(vec3(.05,.36,.40),vec3(.02,.13,.19),uDepth);
  vec3 c=deep+vec3(.55,.85,.72)*net*.55*exp(-dist*.022)*(1.-uDepth*.8);
  gl_FragColor=vec4(c,smoothstep(120.,30.,dist));
  ${finish}
}
`;

/** Project screenshots. The second image pushes the first one out sideways. */
export const screenVertex = /* glsl */ `
varying vec2 vUv;varying float vFog;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vFog=-mv.z;gl_Position=projectionMatrix*mv;}
`;
export const screenFragment = /* glsl */ `
uniform sampler2D uA,uB;uniform float uMix,uLight,uFilm;uniform vec3 uFogCol;uniform float uNear,uFar;
varying vec2 vUv;varying float vFog;
void main(){
  float m=uMix;vec2 u=vUv;vec3 c;
  if(u.x>1.-m){c=texture2D(uB,vec2(u.x-(1.-m),u.y)).rgb;if(uFilm>.5)c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}else c=texture2D(uA,vec2(u.x+m,u.y)).rgb;
  float seam=smoothstep(.012,0.,abs(u.x-(1.-m)))*step(.001,m)*step(m,.999);
  c=mix(c,vec3(1.),seam*.35)*uLight;
  c=mix(c,uFogCol,smoothstep(uNear,uFar,vFog));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}
`;

export const moteVertex = /* glsl */ `
uniform float uTime,uScale;uniform vec3 uCam;attribute float seed;varying float vA;
void main(){
  vec3 b=vec3(46.,30.,46.);
  vec3 p=position+vec3(sin(uTime*.2+seed*40.)*.8,uTime*(.12+seed*.2),cos(uTime*.17+seed*30.)*.8);
  p=mod(p-uCam+b*.5,b)-b*.5+uCam;
  vec4 mv=viewMatrix*vec4(p,1.);
  vA=(.25+seed*.75)*smoothstep(24.,6.,-mv.z)*smoothstep(.4,2.,-mv.z);
  gl_PointSize=uScale*(.5+seed*1.3)/max(-mv.z,.1);
  gl_Position=projectionMatrix*mv;
}
`;
export const moteFragment = /* glsl */ `
varying float vA;
void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.72,1.,.92,smoothstep(.5,.05,d)*vA*.55);}
`;
