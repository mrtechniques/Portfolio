'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CmsProject, ExpoModeSettings } from '@software/types/cms';
import { CHAPTER_SPACING, FIRST_CHAPTER_Z, INTRO_Z, SECTION_THEMES } from './types';
import {
  createBannerTexture,
  createChapterTitleTexture,
  createNodeLabelTexture,
  createProjectPanelTexture,
} from './textures';

interface ExpoWorldProps {
  projects: CmsProject[];
  settings: ExpoModeSettings;
  brandName: string;
  reducedMotion: boolean;
  jumpTarget: { chapterIndex: number; seq: number } | null;
  onActiveChapterChange: (index: number, progress: number) => void;
  onSelectProject: (project: CmsProject) => void;
  onWebglError: () => void;
}

export default function ExpoWorld({
  projects,
  settings,
  brandName,
  reducedMotion,
  jumpTarget,
  onActiveChapterChange,
  onSelectProject,
  onWebglError,
}: ExpoWorldProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Camera & driving physics refs
  const camStateRef = useRef({
    z: 6,
    targetZ: 6,
    velZ: 0,
    x: 0,
    targetX: 0,
    y: 4.2,
    velY: 0,
    minZ: -200,
    maxZ: 10,
  });

  const onSelectRef = useRef(onSelectProject);
  const onProgressRef = useRef(onActiveChapterChange);
  const onErrorRef = useRef(onWebglError);
  useEffect(() => {
    onSelectRef.current = onSelectProject;
    onProgressRef.current = onActiveChapterChange;
    onErrorRef.current = onWebglError;
  }, [onSelectProject, onActiveChapterChange, onWebglError]);

  // Smooth jump when user clicks a chapter in the left rail or closing CTA
  useEffect(() => {
    if (!jumpTarget) return;
    if (jumpTarget.chapterIndex === -1) {
      camStateRef.current.targetZ = 6;
      camStateRef.current.targetX = 0;
    } else if (jumpTarget.chapterIndex === -2) {
      camStateRef.current.targetZ = camStateRef.current.minZ + 12;
      camStateRef.current.targetX = 0;
    } else {
      const z = FIRST_CHAPTER_Z - jumpTarget.chapterIndex * CHAPTER_SPACING + 16;
      camStateRef.current.targetZ = Math.max(camStateRef.current.minZ, Math.min(camStateRef.current.maxZ, z));
      camStateRef.current.targetX = 0;
    }
  }, [jumpTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      onErrorRef.current();
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(SECTION_THEMES[0].bgHex);
    scene.background = initialBg.clone();
    const fog = new THREE.FogExp2(SECTION_THEMES[0].fogHex, 0.0145);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(60, width / Math.max(1, height), 0.1, 420);
    camera.position.set(0, 4.2, 6);

    const closingZ = FIRST_CHAPTER_Z - projects.length * CHAPTER_SPACING - 14;
    const totalTrackLen = Math.abs(closingZ) + 90;
    camStateRef.current.minZ = closingZ + 18;
    camStateRef.current.maxZ = 10;
    camStateRef.current.z = 6;
    camStateRef.current.targetZ = 6;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0x7dd3fc, 1.4);
    keyLight.position.set(12, 24, 20);
    scene.add(keyLight);

    // Track disposable assets
    const disposables: { dispose: () => void }[] = [];
    const trackDisp = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // ================= 1. CONTINUOUS 3D EXHIBITION TRACK =================
    const floorGeo = trackDisp(new THREE.PlaneGeometry(36, totalTrackLen));
    const floorMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0x050b1d,
        roughness: 0.7,
        metalness: 0.35,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.05, -totalTrackLen / 2 + 24);
    scene.add(floor);

    // Longitudinal glowing perspective rails along the entire track
    const railMat = trackDisp(
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })
    );
    [-16, -9, -3.5, 3.5, 9, 16].forEach((rx) => {
      const geo = trackDisp(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(rx, 0.02, 20),
          new THREE.Vector3(rx, 0.02, closingZ - 40),
        ])
      );
      scene.add(new THREE.Line(geo, railMat));
    });

    // Cross-distance spatial markings every 12 world units
    const crossMat = trackDisp(
      new THREE.LineBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.35 })
    );
    for (let z = 12; z >= closingZ - 36; z -= 12) {
      const geo = trackDisp(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-16, 0.01, z),
          new THREE.Vector3(16, 0.01, z),
        ])
      );
      scene.add(new THREE.Line(geo, crossMat));
    }

    // Floating depth starfield particles surrounding the 3D world
    const starCount = reducedMotion ? 160 : 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 140;
      starPos[i * 3 + 1] = Math.random() * 44 - 4;
      starPos[i * 3 + 2] = 20 - Math.random() * (totalTrackLen + 30);
    }
    const starGeo = trackDisp(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = trackDisp(
      new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.28, transparent: true, opacity: 0.65 })
    );
    scene.add(new THREE.Points(starGeo, starMat));

    // ================= 2. OPENING 3D MASTHEAD =================
    const introTex = trackDisp(
      createBannerTexture(
        settings.eyebrow || `${brandName} // EXPO`,
        settings.title || 'Engineering Edition',
        settings.subtitle || 'Scroll or use W/S/A/D to fly through the 3D project world.',
        SECTION_THEMES[0].primary
      )
    );
    const introMesh = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(18, 6.7)),
      trackDisp(new THREE.MeshBasicMaterial({ map: introTex, transparent: true }))
    );
    introMesh.position.set(0, 5.2, INTRO_Z);
    scene.add(introMesh);

    // Subtle wireframe opening arch
    const archGeo = trackDisp(new THREE.TorusGeometry(13.5, 0.09, 8, 64, Math.PI));
    const archMat = trackDisp(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    const introArch = new THREE.Mesh(archGeo, archMat);
    introArch.position.set(0, 0, INTRO_Z - 4);
    scene.add(introArch);

    // ================= 3. PROJECT MONOLITHS + INTEGRATED 3D SPATIAL GRAPH =================
    const clickableMeshes: THREE.Object3D[] = [];
    const graphNodeRefs: {
      mesh: THREE.Mesh;
      chapterZ: number;
      basePos: THREE.Vector3;
      phase: number;
    }[] = [];
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');

    projects.forEach((project, idx) => {
      const z = FIRST_CHAPTER_Z - idx * CHAPTER_SPACING;
      const theme = SECTION_THEMES[idx % SECTION_THEMES.length];
      const side = idx % 2 === 0 ? -1 : 1; // alternate left/right along runway
      const accentColor = new THREE.Color(theme.primary);

      // Architectural wireframe gate framing each chapter
      const gateGeo = trackDisp(new THREE.BoxGeometry(28, 15, 0.14));
      const gateEdges = trackDisp(new THREE.EdgesGeometry(gateGeo));
      const gateMat = trackDisp(
        new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.22 })
      );
      const gate = new THREE.LineSegments(gateEdges, gateMat);
      gate.position.set(0, 7.5, z + 6.5);
      scene.add(gate);

      // 3D Chapter Heading Floating Directly Above the Track
      const titleTex = trackDisp(
        createChapterTitleTexture(
          String(idx + 1).padStart(2, '0'),
          project.category,
          project.name,
          project.status,
          theme.primary
        )
      );
      const titlePlane = new THREE.Mesh(
        trackDisp(new THREE.PlaneGeometry(15, 3.5)),
        trackDisp(new THREE.MeshBasicMaterial({ map: titleTex, transparent: true }))
      );
      titlePlane.position.set(side * -1.4, 9.8, z + 1.5);
      titlePlane.userData = { project };
      scene.add(titlePlane);
      clickableMeshes.push(titlePlane);

      // Physical 3D Information Display Monolith (beveled thickness + info texture)
      const panelTex = trackDisp(createProjectPanelTexture(project, theme.primary));
      const slabGeo = trackDisp(new THREE.BoxGeometry(10.2, 6.8, 0.35));
      const slabMat = trackDisp(
        new THREE.MeshStandardMaterial({ color: 0x070d1f, roughness: 0.5, metalness: 0.5 })
      );
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.set(side * -5.2, 4.3, z);
      slab.rotation.y = side * -0.2;
      slab.userData = { project };
      scene.add(slab);
      clickableMeshes.push(slab);

      const frontPlane = new THREE.Mesh(
        trackDisp(new THREE.PlaneGeometry(10.0, 6.6)),
        trackDisp(new THREE.MeshBasicMaterial({ map: panelTex, transparent: true }))
      );
      frontPlane.position.set(0, 0, 0.19);
      frontPlane.userData = { project };
      slab.add(frontPlane);
      clickableMeshes.push(frontPlane);

      // Separate Physical 3D Cover Image / Preview Frame across the track
      const mediaSlabGeo = trackDisp(new THREE.BoxGeometry(9.6, 6.0, 0.35));
      const mediaFrame = new THREE.Mesh(mediaSlabGeo, slabMat);
      mediaFrame.position.set(side * 5.2, 4.6, z - 1.2);
      mediaFrame.rotation.y = side * 0.22;
      mediaFrame.userData = { project };
      scene.add(mediaFrame);
      clickableMeshes.push(mediaFrame);

      const mediaEdges = trackDisp(new THREE.EdgesGeometry(mediaSlabGeo));
      const mediaWire = new THREE.LineSegments(
        mediaEdges,
        trackDisp(new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.7 }))
      );
      mediaFrame.add(mediaWire);

      if (project.coverImage) {
        const placeholderMat = trackDisp(
          new THREE.MeshBasicMaterial({ color: 0x0c162d })
        );
        const imgMesh = new THREE.Mesh(
          trackDisp(new THREE.PlaneGeometry(9.2, 5.6)),
          placeholderMat
        );
        imgMesh.position.set(0, 0, 0.19);
        imgMesh.userData = { project };
        mediaFrame.add(imgMesh);
        clickableMeshes.push(imgMesh);

        texLoader.load(
          project.coverImage,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            loadedTex.anisotropy = 4;
            imgMesh.material = new THREE.MeshBasicMaterial({ map: loadedTex });
            disposables.push(loadedTex);
            disposables.push(imgMesh.material as THREE.Material);
          },
          undefined,
          () => {
            // Keep clean dark placeholder on CORS/load failure
          }
        );
      }

      // Integrated 3D Spatial Graph Nodes tethered directly to this project monolith
      const nodeTags = project.tags.slice(0, 5);
      const nodeGeo = trackDisp(new THREE.OctahedronGeometry(0.45, 0));
      nodeTags.forEach((tag, ti) => {
        const angle = (ti / Math.max(1, nodeTags.length)) * Math.PI + 0.25;
        const nx = side * 2.2 + Math.cos(angle) * 9.5;
        const ny = 2.6 + Math.sin(angle) * 6.8 + (ti % 2) * 1.4;
        const nz = z + Math.sin(angle) * 4.5;

        const nodeMat = trackDisp(
          new THREE.MeshBasicMaterial({
            color: accentColor,
            wireframe: ti % 2 === 1,
            transparent: true,
            opacity: 0.85,
          })
        );
        const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
        nodeMesh.position.set(nx, ny, nz);
        scene.add(nodeMesh);

        // Floating sprite label attached to node
        const lblTex = trackDisp(createNodeLabelTexture(tag, theme.primary));
        const lblMat = trackDisp(
          new THREE.SpriteMaterial({ map: lblTex, transparent: true, opacity: 0.85 })
        );
        const sprite = new THREE.Sprite(lblMat);
        sprite.scale.set(3.2, 0.6, 1);
        sprite.position.set(0, 0.85, 0);
        nodeMesh.add(sprite);

        // 3D Tether Line connecting graph node directly to the project slab
        const tetherGeo = trackDisp(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(nx, ny, nz),
            new THREE.Vector3(side * -1.2, 4.3, z),
          ])
        );
        const tetherMat = trackDisp(
          new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.34 })
        );
        scene.add(new THREE.Line(tetherGeo, tetherMat));

        graphNodeRefs.push({
          mesh: nodeMesh,
          chapterZ: z,
          basePos: new THREE.Vector3(nx, ny, nz),
          phase: ti * 1.3 + idx * 0.7,
        });
      });
    });

    // ================= 4. CLOSING 3D BANNER =================
    const closingTex = trackDisp(
      createBannerTexture(
        `${brandName} // END OF TRACK`,
        settings.closingHeading || 'End of Exhibition',
        settings.closingText || 'Use Come Back to return to the normal Projects section.',
        '#e2e8f0'
      )
    );
    const closingMesh = new THREE.Mesh(
      trackDisp(new THREE.PlaneGeometry(17, 6.2)),
      trackDisp(new THREE.MeshBasicMaterial({ map: closingTex, transparent: true }))
    );
    closingMesh.position.set(0, 5.2, closingZ);
    scene.add(closingMesh);

    // ================= 5. DRIVING CONTROLS + WHEEL + TOUCH + RAYCAST =================
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys.add(e.code);
      if (e.code === 'Space' && camStateRef.current.y <= 4.25 && !reducedMotion) {
        camStateRef.current.velY = 0.24; // Hop!
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY;
      camStateRef.current.targetZ = Math.max(
        camStateRef.current.minZ,
        Math.min(camStateRef.current.maxZ, camStateRef.current.targetZ - delta * 0.048)
      );
    };

    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      const dy = touchY - e.touches[0].clientY;
      touchY = e.touches[0].clientY;
      camStateRef.current.targetZ = Math.max(
        camStateRef.current.minZ,
        Math.min(camStateRef.current.maxZ, camStateRef.current.targetZ - dy * 0.14)
      );
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const proj = hits[0].object.userData?.project as CmsProject | undefined;
        if (proj) onSelectRef.current(proj);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // ================= 6. CONTINUOUS RENDER & SPATIAL ENVIRONMENT LOOP =================
    let rafId = 0;
    let time = 0;
    let lastIdx = -1;
    let lastProgress = -1;
    const targetBgColor = new THREE.Color();
    const targetFogColor = new THREE.Color();
    const targetGridColor = new THREE.Color();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      time += 0.016;
      const s = camStateRef.current;

      // Driving keyboard input
      if (keys.has('KeyW') || keys.has('ArrowUp')) {
        s.targetZ = Math.max(s.minZ, s.targetZ - 0.62);
      }
      if (keys.has('KeyS') || keys.has('ArrowDown')) {
        s.targetZ = Math.min(s.maxZ, s.targetZ + 0.62);
      }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) {
        s.targetX = Math.max(-7.5, s.targetX - 0.24);
      }
      if (keys.has('KeyD') || keys.has('ArrowRight')) {
        s.targetX = Math.min(7.5, s.targetX + 0.24);
      }

      // Smooth damping
      const prevZ = s.z;
      const damp = reducedMotion ? 1 : 0.075;
      s.z += (s.targetZ - s.z) * damp;
      s.x += (s.targetX - s.x) * damp;
      s.velZ = s.z - prevZ;

      // Hop physics
      if (s.y > 4.2 || s.velY !== 0) {
        s.y += s.velY;
        s.velY -= 0.012;
        if (s.y <= 4.2) {
          s.y = 4.2;
          s.velY = 0;
        }
      }

      // Update PerspectiveCamera
      camera.position.set(s.x, s.y, s.z);
      camera.lookAt(s.x * 0.45, 4.3, s.z - 22);
      // Subtle banking roll while steering
      camera.rotation.z = reducedMotion ? 0 : (s.targetX - s.x) * -0.012;

      // Journey progress (0..1)
      const progress = Math.max(0, Math.min(1, (6 - s.z) / Math.max(1, 6 - s.minZ)));

      // Determine active chapter & smoothly interpolate section environment colors
      let activeIdx = 0;
      if (projects.length > 0) {
        activeIdx = Math.max(
          0,
          Math.min(
            projects.length - 1,
            Math.round((FIRST_CHAPTER_Z + 14 - s.z) / CHAPTER_SPACING)
          )
        );
      }
      const theme = SECTION_THEMES[activeIdx % SECTION_THEMES.length];
      targetBgColor.set(theme.bgHex);
      targetFogColor.set(theme.fogHex);
      targetGridColor.set(theme.gridHex);
      (scene.background as THREE.Color).lerp(targetBgColor, 0.045);
      fog.color.lerp(targetFogColor, 0.045);
      railMat.color.lerp(targetGridColor, 0.05);
      crossMat.color.lerp(targetGridColor, 0.05);

      // Animate integrated 3D spatial graph nodes (pulse brighter when near camera)
      if (!reducedMotion) {
        graphNodeRefs.forEach((gn) => {
          gn.mesh.rotation.y += 0.012;
          gn.mesh.rotation.x += 0.008;
          gn.mesh.position.y = gn.basePos.y + Math.sin(time * 1.4 + gn.phase) * 0.32;
          const dist = Math.abs(gn.chapterZ - (s.z - 16));
          const focusScale = dist < 24 ? 1.35 - (dist / 24) * 0.35 : 0.9;
          gn.mesh.scale.setScalar(focusScale);
        });
      }

      renderer.render(scene, camera);

      if (activeIdx !== lastIdx || Math.abs(progress - lastProgress) > 0.004) {
        lastIdx = activeIdx;
        lastProgress = progress;
        onProgressRef.current(activeIdx, progress);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [projects, settings, brandName, reducedMotion]);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
