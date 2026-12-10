"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface SkillIntelligenceSceneProps {
  className?: string;
  compact?: boolean;
}

export function SkillIntelligenceScene({
  className = "",
  compact = false,
}: SkillIntelligenceSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 360;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, compact ? 5.9 : 5.4);

    // Corporate lighting rig
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x60a5fa, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-5, -3, 3);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(0x818cf8, 2.5, 14);
    accentLight.position.set(0, 2.5, 2.5);
    scene.add(accentLight);

    // Root 3D group for pointer parallax
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Inner faceted executive core
    const coreGeo = new THREE.IcosahedronGeometry(1.12, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f2b52,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.38,
      metalness: 0.72,
      roughness: 0.25,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 2. Outer crisp geodesic wireframe lattice
    const wireGeo = new THREE.IcosahedronGeometry(1.42, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.32,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(wireMesh);

    // 3. Three corporate competency orbital rings
    const ringConfigs = [
      { radius: 1.85, tube: 0.014, color: 0x38bdf8, rx: 1.18, ry: 0.35, opacity: 0.65 },
      { radius: 2.15, tube: 0.011, color: 0x60a5fa, rx: -0.95, ry: 0.85, opacity: 0.45 },
      { radius: 2.42, tube: 0.01, color: 0x818cf8, rx: 0.42, ry: -1.1, opacity: 0.35 },
    ];
    const rings: THREE.Mesh[] = [];
    const ringGeos: THREE.TorusGeometry[] = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];

    ringConfigs.forEach((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 96);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.set(cfg.rx, cfg.ry, 0);
      rootGroup.add(rMesh);
      rings.push(rMesh);
      ringGeos.push(rGeo);
      ringMats.push(rMat);
    });

    // 4. Competency network nodes & subtle edge connections
    const nodePositions: THREE.Vector3[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.055, 14, 14);
    const nodeMatBlue = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const nodeMatIndigo = new THREE.MeshBasicMaterial({ color: 0xa5b4fc });
    const nodeMatEmerald = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const nodeMats = [nodeMatBlue, nodeMatIndigo, nodeMatEmerald];

    const nodeCount = 18;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const r = 1.72 + (i % 3) * 0.24;
      const pos = new THREE.Vector3(
        Math.cos(theta) * radiusAtY * r,
        y * r,
        Math.sin(theta) * radiusAtY * r
      );
      nodePositions.push(pos);
      const node = new THREE.Mesh(nodeGeo, nodeMats[i % nodeMats.length]);
      node.position.copy(pos);
      rootGroup.add(node);
    }

    const lineCoords: number[] = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.85) {
          lineCoords.push(
            nodePositions[i].x,
            nodePositions[i].y,
            nodePositions[i].z,
            nodePositions[j].x,
            nodePositions[j].y,
            nodePositions[j].z
          );
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineCoords, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.24,
    });
    const networkLines = new THREE.LineSegments(lineGeo, lineMat);
    rootGroup.add(networkLines);

    // Pointer parallax state
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointer.targetX = nx * 0.28;
      pointer.targetY = ny * 0.18;
    };
    const onPointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsed = clock.getElapsedTime();
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;

      rootGroup.rotation.y = elapsed * 0.16 + pointer.x;
      rootGroup.rotation.x = Math.sin(elapsed * 0.25) * 0.08 + pointer.y;

      coreMesh.rotation.y = -elapsed * 0.12;
      wireMesh.rotation.y = elapsed * 0.08;
      if (rings[0]) rings[0].rotation.z = elapsed * 0.22;
      if (rings[1]) rings[1].rotation.z = -elapsed * 0.16;
      if (rings[2]) rings[2].rotation.z = elapsed * 0.11;

      renderer?.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      nodeGeo.dispose();
      nodeMats.forEach((m) => m.dispose());
      lineGeo.dispose();
      lineMat.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      renderer?.dispose();
    };
  }, [compact]);

  if (webglFallback) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b1f3b] to-[#132c52] border border-blue-500/20 ${className}`}
      >
        <div className="w-36 h-36 rounded-full border-2 border-cyan-400/40 flex items-center justify-center shadow-[0_0_50px_rgba(56,189,248,0.25)]">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 opacity-80" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${className}`}
      aria-label="Interactive 3D Statistical Skill Intelligence Network"
    />
  );
}
