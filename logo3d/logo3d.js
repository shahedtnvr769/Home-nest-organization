(function () {
  var IMG_W = 566, IMG_H = 559;
  var WORLD_W = 7.2, U = WORLD_W / IMG_W;
  var CX = IMG_W / 2, CY = IMG_H / 2;

  var EXTRA = [
    { src: 1, x: 65.63413321450979, y: 247.06202545621775, ax: 81.97558204546121, ay: 251.74786050510673, phi: 2.8623399732707004, sc: 0.9 },
    { src: 53, x: 439.19488293200607, y: 408.74338095585574, ax: 425.1012441985704, ay: 399.23710159685305, phi: -0.593411945678072, sc: 0.9 },
    { src: 2, x: 232.97672884055476, y: 473.55512800101684, ax: 235.6361147462387, ay: 456.7644262108995, phi: -1.7278759594743864, sc: 0.9 }
  ];

  var LEAVES = [
    { id: 1, x: 323, y: 23, w: 50, h: 50, bx: 368.0, by: 68.0, tx: 327.0, ty: 26.0 },
    { id: 2, x: 190, y: 37, w: 41, h: 38, bx: 193.0, by: 70.0, tx: 227.0, ty: 41.0 },
    { id: 4, x: 411, y: 68, w: 23, h: 39, bx: 424.0, by: 103.0, tx: 420.0, ty: 71.0 },
    { id: 6, x: 104, y: 70, w: 35, h: 56, bx: 113.0, by: 122.0, tx: 127.0, ty: 73.0 },
    { id: 19, x: 72, y: 106, w: 42, h: 49, bx: 109.0, by: 150.0, tx: 75.0, ty: 109.0 },
    { id: 22, x: 460, y: 111, w: 37, h: 62, bx: 472.0, by: 169.0, tx: 482.0, ty: 114.0 },
    { id: 29, x: 473, y: 167, w: 43, h: 26, bx: 476.0, by: 184.0, tx: 512.0, ty: 177.0 },
    { id: 27, x: 205, y: 148, w: 53, h: 32, bx: 208.0, by: 171.0, tx: 254.0, ty: 154.0 },
    { id: 36, x: 172, y: 192, w: 41, h: 27, bx: 175.0, by: 213.0, tx: 209.0, ty: 197.0 },
    { id: 46, x: 467, y: 327, w: 38, h: 35, bx: 470.0, by: 357.0, tx: 501.0, ty: 332.0 },
    { id: 53, x: 93, y: 381, w: 48, h: 38, bx: 137.0, by: 410.0, tx: 96.0, ty: 384.0 },
    { id: 61, x: 136, y: 426, w: 35, h: 24, bx: 167.0, by: 433.0, tx: 139.0, ty: 443.0 },
    { id: 63, x: 345, y: 441, w: 60, h: 34, bx: 348.0, by: 459.0, tx: 401.0, ty: 455.0 },
    { id: 64, x: 298, y: 456, w: 45, h: 40, bx: 338.0, by: 461.0, tx: 301.0, ty: 492.0 }
  ];

  function showFallback(stage, basePath) {
    stage.innerHTML = '';
    stage.style.position = 'relative';
    var base = document.createElement('img');
    base.src = basePath + '/base.png';
    base.alt = 'Home Nest Organization';
    base.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;mix-blend-mode:multiply;';
    var txt = document.createElement('img');
    txt.src = basePath + '/text.png';
    txt.alt = '';
    txt.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;';
    stage.appendChild(base);
    stage.appendChild(txt);
  }

  function loadImg(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error(src)); };
      im.src = src;
    });
  }

  function init() {
    var stages = Array.prototype.slice.call(document.querySelectorAll('.hn-3d-logo'));
    if (!stages.length) return;

    var basePath = stages[0].getAttribute('data-logo-base') || 'logo3d/hn';
    stages.forEach(function (s) { showFallback(s, s.getAttribute('data-logo-base') || basePath); });
    if (!window.THREE) {
      return;
    }

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var K = reduced ? 0.3 : 1;
    var ids = LEAVES.map(function (l) { return l.id; });
    var jobs = [loadImg(basePath + '/base.png'), loadImg(basePath + '/text.png'), loadImg(basePath + '/depth.png')]
      .concat(ids.map(function (id) { return loadImg(basePath + '/leaf' + id + '.png'); }));

    Promise.all(jobs).then(function (imgs) {
      var baseImg = imgs[0], textImg = imgs[1], depthImg = imgs[2];
      var DW = depthImg.width, DH = depthImg.height, HMAX = 0.42;
      var dd = null;

      try {
        var dc = document.createElement('canvas');
        dc.width = DW; dc.height = DH;
        var dx = dc.getContext('2d');
        dx.drawImage(depthImg, 0, 0);
        dd = dx.getImageData(0, 0, DW, DH).data;
      } catch (e) {
        stages.forEach(function (s) { showFallback(s, s.getAttribute('data-logo-base') || basePath); });
        return;
      }

      function heightAt(px, py) {
        var ix = Math.max(0, Math.min(DW - 1, Math.round(px / IMG_W * (DW - 1))));
        var iy = Math.max(0, Math.min(DH - 1, Math.round(py / IMG_H * (DH - 1))));
        return dd[(iy * DW + ix) * 4] / 255 * HMAX;
      }

      var textSideCanvas = document.createElement('canvas');
      textSideCanvas.width = textImg.width; textSideCanvas.height = textImg.height;
      var sx = textSideCanvas.getContext('2d');
      sx.drawImage(textImg, 0, 0);
      sx.globalCompositeOperation = 'source-in';
      sx.fillStyle = '#d9d3c6';
      sx.fillRect(0, 0, textSideCanvas.width, textSideCanvas.height);

      var NX = 5, NY = 10, SN = 10;

      function buildLeaf(L) {
        var phi0 = Math.atan2(-(L.ty - L.by), L.tx - L.bx);
        var a = -(phi0 - Math.PI / 2), ca = Math.cos(a), sa = Math.sin(a);
        var n = (NX + 1) * (NY + 1);
        var rest = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx = [];
        for (var iy = 0; iy <= NY; iy++) {
          for (var ix = 0; ix <= NX; ix++) {
            var q = iy * (NX + 1) + ix;
            var vx = L.x + ix / NX * L.w - L.bx;
            var vy = -(L.y + iy / NY * L.h - L.by);
            rest[q * 2] = (vx * ca - vy * sa) * U;
            rest[q * 2 + 1] = (vx * sa + vy * ca) * U;
            uv[q * 2] = ix / NX; uv[q * 2 + 1] = 1 - iy / NY;
            if (ix < NX && iy < NY) {
              var p0 = q, p1 = q + 1, p2 = q + NX + 1, p3 = q + NX + 2;
              idx.push(p0, p2, p1, p1, p2, p3);
            }
          }
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(idx);
        return { geo: g, rest: rest, n: n, len: Math.hypot(L.tx - L.bx, L.ty - L.by) * U };
      }

      function deform(o, t, bend, fl, twist) {
        var arr = o.bl.geo.attributes.position.array, rest = o.bl.rest, len = o.bl.len;
        for (var q = 0; q < o.bl.n; q++) {
          var x0 = rest[q * 2], y0 = rest[q * 2 + 1];
          if (y0 <= 0) { arr[q * 3] = x0; arr[q * 3 + 1] = y0; arr[q * 3 + 2] = 0; continue; }
          var s = Math.min(y0 / len, 1.15);
          var cx = 0, cy = 0, ds = y0 / 6;
          for (var j = 0; j < 6; j++) {
            var sj = (j + 0.5) / 6 * s;
            var th = bend * Math.pow(sj, 1.3) + fl * sj * sj;
            cx += Math.sin(th) * ds; cy += Math.cos(th) * ds;
          }
          var thv = bend * Math.pow(s, 1.3) + fl * s * s;
          arr[q * 3] = cx + x0 * Math.cos(thv);
          arr[q * 3 + 1] = cy - x0 * Math.sin(thv);
          arr[q * 3 + 2] = x0 * twist * s + 0.05 * s * s * Math.sin(t * 5 * o.sp + o.ph + y0 * 7) * K;
        }
        o.bl.geo.attributes.position.needsUpdate = true;
      }

      function updateStem(o, bx, by) {
        var arr = o.stem.geometry.attributes.position.array;
        var cxm = (o.ax + bx) / 2 + (-(by - o.ay)) * 0.12 * o.bend;
        var cym = (o.ay + by) / 2 + (bx - o.ax) * 0.12 * o.bend;
        for (var j = 0; j < SN; j++) {
          var u = j / (SN - 1), iu = 1 - u;
          var x = iu * iu * o.ax + 2 * iu * u * cxm + u * u * bx;
          var y = iu * iu * o.ay + 2 * iu * u * cym + u * u * by;
          var tx = 2 * iu * (cxm - o.ax) + 2 * u * (bx - cxm);
          var ty = 2 * iu * (cym - o.ay) + 2 * u * (by - cym);
          var tl = Math.hypot(tx, ty) || 1;
          var hw = 0.022 - 0.008 * u;
          arr[j * 6] = x - ty / tl * hw; arr[j * 6 + 1] = y + tx / tl * hw; arr[j * 6 + 2] = o.az + 0.02 * u;
          arr[j * 6 + 3] = x + ty / tl * hw; arr[j * 6 + 4] = y - tx / tl * hw; arr[j * 6 + 5] = o.az + 0.02 * u;
        }
        o.stem.geometry.attributes.position.needsUpdate = true;
      }

      function createInstance(stage) {
        var renderer;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch (e) {
          showFallback(stage, stage.getAttribute('data-logo-base') || basePath);
          return null;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.mixBlendMode = 'multiply';

        function tex(img) {
          var t = new THREE.Texture(img);
          t.anisotropy = renderer.capabilities.getMaxAnisotropy();
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.needsUpdate = true;
          return t;
        }

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
        camera.position.set(0, 0, 14.2);
        var logo = new THREE.Group();
        scene.add(logo);

        var segX = DW - 1, segY = DH - 1;
        var bg = new THREE.PlaneGeometry(IMG_W * U, IMG_H * U, segX, segY);
        var pos = bg.attributes.position;
        for (var i = 0; i < pos.count; i++) {
          var gx = i % (segX + 1), gy = Math.floor(i / (segX + 1));
          pos.setZ(i, dd[(gy * DW + gx) * 4] / 255 * HMAX);
        }
        bg.computeVertexNormals();
        logo.add(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: tex(baseImg) })));

        var tgeo = new THREE.PlaneGeometry(IMG_W * U, IMG_H * U);
        var sideTex = new THREE.CanvasTexture(textSideCanvas);
        sideTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        var sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, alphaTest: 0.5 });
        var zFront = 0.78;
        for (var k = 1; k <= 8; k++) {
          var layer = new THREE.Mesh(tgeo, sideMat);
          layer.position.z = zFront - k * 0.024;
          logo.add(layer);
        }
        var front = new THREE.Mesh(tgeo, new THREE.MeshBasicMaterial({ map: tex(textImg), transparent: true, alphaTest: 0.02 }));
        front.position.z = zFront;
        logo.add(front);

        var placed = LEAVES.map(function (L, i) {
          return { i: i, px: L.bx, py: L.by, phi: Math.atan2(-(L.ty - L.by), L.tx - L.bx), sc: 1 };
        });
        EXTRA.forEach(function (E) {
          placed.push({ i: ids.indexOf(E.src), px: E.x, py: E.y, ax: E.ax, ay: E.ay, phi: E.phi, sc: E.sc });
        });

        var stemMat = new THREE.MeshBasicMaterial({ color: 0x4a2f1b, side: THREE.DoubleSide, transparent: true, depthWrite: false });
        var objs = placed.map(function (Pl, idx) {
          var L = LEAVES[Pl.i];
          var bl = buildLeaf(L);
          var mat = new THREE.MeshBasicMaterial({ map: tex(imgs[3 + Pl.i]), transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide });
          var mesh = new THREE.Mesh(bl.geo, mat);
          mesh.scale.setScalar(Pl.sc);
          mesh.renderOrder = 3;
          mesh.frustumCulled = false;
          var pivot = new THREE.Group();
          pivot.add(mesh);
          var rot0 = Pl.phi - Math.PI / 2;
          var z0 = heightAt(Pl.px, Pl.py) + 0.11;
          var wx = (Pl.px - CX) * U, wy = -(Pl.py - CY) * U;
          pivot.position.set(wx, wy, z0);
          pivot.rotation.z = rot0;
          logo.add(pivot);
          var o = {
            bl: bl, pivot: pivot, rot0: rot0, z0: z0, wx: wx, wy: wy, phi: Pl.phi, sc: Pl.sc,
            ph: (idx * 2.399) % 6.283, sp: 0.85 + ((idx * 37) % 10) / 18,
            bend: 0, vel: 0, twist: 0, flA: 0.14 + ((idx * 53) % 10) / 100
          };
          if (Pl.ax !== undefined) {
            var sg = new THREE.BufferGeometry();
            sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 2 * 3), 3));
            var si = [];
            for (var j = 0; j < SN - 1; j++) { var b = j * 2; si.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
            sg.setIndex(si);
            var sm = new THREE.Mesh(sg, stemMat);
            sm.renderOrder = 2; sm.frustumCulled = false;
            logo.add(sm);
            o.stem = sm;
            o.ax = (Pl.ax - CX) * U; o.ay = -(Pl.ay - CY) * U;
            o.az = heightAt(Pl.ax, Pl.ay) + 0.09;
          }
          return o;
        });

        stage.innerHTML = '';
        stage.appendChild(renderer.domElement);

        renderer.domElement.addEventListener('webglcontextlost', function (e) {
          e.preventDefault();
          showFallback(stage, stage.getAttribute('data-logo-base') || basePath);
        });

        function resize() {
          var w = stage.clientWidth, h = stage.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
        resize();
        if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
        window.addEventListener('resize', resize);

        return {
          stage: stage,
          renderer: renderer,
          scene: scene,
          camera: camera,
          logo: logo,
          objs: objs,
          px: 0,
          py: 0
        };
      }

      var instances = stages.map(createInstance).filter(Boolean);
      if (!instances.length) return;

      window.addEventListener('pointermove', function (e) {
        for (var i = 0; i < instances.length; i++) {
          var inst = instances[i];
          var r = inst.stage.getBoundingClientRect();
          inst.px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width / 2)));
          inst.py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height / 2)));
        }
      });

      var clock = new THREE.Clock();
      (function frame() {
        var dt = Math.min(clock.getDelta(), 0.05);
        var t = clock.elapsedTime;
        var om = -0.3 + 0.3 * Math.sin(t * 0.17);
        var wdx = Math.cos(om), wdy = Math.sin(om);

        for (var m = 0; m < instances.length; m++) {
          var inst = instances[m];
          var objs = inst.objs;
          for (var i = 0; i < objs.length; i++) {
            var o = objs[i];
            var gust = Math.max(0, Math.sin(t * 0.55 - o.wx * 0.45 + 1.3));
            var W = 0.45 + 0.3 * Math.sin(t * 0.7 - o.wx * 0.4) + 1.0 * gust * gust;
            var lat = wdx * Math.sin(o.phi) - wdy * Math.cos(o.phi);
            var turb = 0.22 * Math.sin(t * 2.4 * o.sp + o.ph) + 0.12 * Math.sin(t * 4.3 * o.sp + o.ph * 2);
            var target = (0.85 * W * lat + 0.12 * Math.cos(o.phi) + turb * (0.4 + W)) * K;
            var acc = 26 * (target - o.bend) - 2.6 * o.vel;
            o.vel += acc * dt; o.bend += o.vel * dt;
            o.bend = Math.max(-1.1, Math.min(1.1, o.bend));
            var fl = o.flA * Math.sin(t * (6 + 3 * o.sp) + o.ph) * (0.25 + W) * K;
            var tw = (0.5 * Math.sin(t * 1.9 * o.sp + o.ph) * (0.3 + W) + 0.5 * wdx * Math.cos(o.phi)) * K;
            o.twist += (tw - o.twist) * Math.min(1, dt * 5);
            o.pivot.rotation.z = o.rot0 + o.bend * 0.16;
            var bx = o.wx + Math.cos(o.phi + Math.PI / 2) * o.bend * 0.03 * -1;
            var by = o.wy + Math.sin(o.phi + Math.PI / 2) * o.bend * 0.03 * -1;
            if (o.stem) { o.pivot.position.x = bx; o.pivot.position.y = by; updateStem(o, bx, by); }
            deform(o, t, o.bend, fl, o.twist);
          }
          var idle = Math.sin(t * 0.35) * 0.1 * K;
          inst.logo.rotation.x += (inst.py * 0.18 * K - inst.logo.rotation.x) * 0.06;
          inst.logo.rotation.y += (inst.px * 0.3 * K + idle - inst.logo.rotation.y) * 0.06;
          inst.renderer.render(inst.scene, inst.camera);
        }
        requestAnimationFrame(frame);
      })();
    }).catch(function () {
      stages.forEach(function (s) { showFallback(s, s.getAttribute('data-logo-base') || basePath); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
