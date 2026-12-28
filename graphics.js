// Capa visual: cielo procedural, reflejos de entorno, contraluz y corrección de color.
export function createGraphics(THREE, renderer, scene) {
  const uniforms = {
    top: {value: new THREE.Color()}, mid: {value: new THREE.Color()}, low: {value: new THREE.Color()},
    sunDir: {value: new THREE.Vector3(-.35, .28, -.9).normalize()}, night: {value: 0}, time: {value: 0}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: `varying vec3 d; void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform vec3 top,mid,low,sunDir; uniform float night,time; varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float v=95.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}
      void main(){
        float y=max(d.y,0.);
        vec3 c=mix(low,mid,smoothstep(0.,.18,y));c=mix(c,top,smoothstep(.15,.65,y));
        float s=max(dot(d,sunDir),0.);
        c+=mix(vec3(1.,.72,.4),vec3(.55,.65,1.),night)*(pow(s,600.)*2.2+pow(s,12.)*.28);
        vec2 uv=d.xz/(d.y+.18)*1.6+vec2(time*.008,0.);
        float cl=smoothstep(.48,.82,fbm(uv))*smoothstep(.02,.2,d.y);
        c=mix(c,mix(low*1.25+.12,mid,night*.6),cl*.75);
        vec2 g=d.xz/(d.y+.4)*140.;
        c+=night*step(.993,h(floor(g)))*smoothstep(.45,.1,length(fract(g)-.5))*smoothstep(.08,.3,d.y);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), material);
  dome.renderOrder = -10; dome.frustumCulled = false;
  dome.onBeforeRender = (r, s, camera) => {
    dome.matrixWorld.setPosition(camera.position);
    dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld);
    uniforms.time.value = performance.now() / 1000;
  };
  scene.add(dome);

  const back = new THREE.DirectionalLight(0x8fb4ff, 1.1);
  back.position.set(6, 5, -10); scene.add(back);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(dome.geometry, material));
  let envTarget;

  return {
    setTheme(sky, accent) {
      uniforms.top.value.set(sky[0]); uniforms.mid.value.set(sky[1]); uniforms.low.value.set(sky[2] || sky[1]);
      const c = uniforms.top.value;
      uniforms.night.value = c.r * .2126 + c.g * .7152 + c.b * .0722 < .09 ? 1 : 0;
      back.color.set(accent ?? 0x8fb4ff).lerp(new THREE.Color(0xffffff), .35);
      envTarget?.dispose();
      envTarget = pmrem.fromScene(envScene, .04, .1, 200);
      scene.environment = envTarget.texture;
    }
  };
}

export const gradeShader = {
  uniforms: {tDiffuse: {value: null}, forestMode: {value: 0}},
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float forestMode;varying vec2 v;
    void main(){vec3 c=texture2D(tDiffuse,v).rgb;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,mix(1.14,.88,forestMode));
      c=mix(c,c*c*(3.-2.*c),mix(.22,.08,forestMode));
      c*=mix(vec3(.95,.98,1.07),vec3(1.05,1.01,.95),smoothstep(.15,.8,l));
      c*=1.-mix(.32,.12,forestMode)*smoothstep(.35,.85,distance(v,vec2(.5)));
      gl_FragColor=vec4(c,1.);}`
};
