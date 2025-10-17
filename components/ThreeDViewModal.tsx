/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

interface ThreeDViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  sceneImageUrl: string | null;
  productImageUrl: string | null;
  placement: { xPercent: number; yPercent: number } | null;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const ThreeDViewModal: React.FC<ThreeDViewModalProps> = ({ isOpen, onClose, sceneImageUrl, productImageUrl, placement }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    if (!isOpen || !mountRef.current || !sceneImageUrl || !productImageUrl || !placement) {
        return;
    }

    const mount = mountRef.current;
    let scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer;
    let productSprite: THREE.Sprite;

    const init = () => {
        // Scene
        scene = new THREE.Scene();
        
        // Camera
        const aspectRatio = mount.clientWidth / mount.clientHeight;
        camera = new THREE.PerspectiveCamera(75, aspectRatio, 0.1, 1000);
        camera.position.z = 5;

        // Renderer
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        mount.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.screenSpacePanning = false;
        controls.minDistance = 2;
        controls.maxDistance = 20;
        controls.maxPolarAngle = Math.PI / 2;
        controlsRef.current = controls;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(5, 5, 5);
        scene.add(directionalLight);

        // Load textures
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(sceneImageUrl, (texture) => {
            scene.background = texture;
        });

        const productTexture = textureLoader.load(productImageUrl, (texture) => {
            const productAspectRatio = texture.image.width / texture.image.height;
            const spriteHeight = 2; // Arbitrary height in 3D space
            productSprite.scale.set(spriteHeight * productAspectRatio, spriteHeight, 1);
        });
        const spriteMaterial = new THREE.SpriteMaterial({ map: productTexture, transparent: true });
        productSprite = new THREE.Sprite(spriteMaterial);

        // Position the sprite
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const height = 2 * Math.tan(vFov / 2) * camera.position.z;
        const width = height * camera.aspect;

        const x = (placement.xPercent / 100 - 0.5) * width;
        const y = -(placement.yPercent / 100 - 0.5) * height; // Y is inverted in screen vs 3D
        productSprite.position.set(x, y, 0);
        
        scene.add(productSprite);
        
        animate();
    };

    const animate = () => {
        animationFrameId.current = requestAnimationFrame(animate);
        controlsRef.current?.update();
        rendererRef.current?.render(scene, camera);
    };

    const handleResize = () => {
        if (mountRef.current && rendererRef.current) {
            const width = mountRef.current.clientWidth;
            const height = mountRef.current.clientHeight;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            rendererRef.current.setSize(width, height);
        }
    };
    
    init();
    window.addEventListener('resize', handleResize);

    return () => {
        window.removeEventListener('resize', handleResize);
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
        if (rendererRef.current) {
            rendererRef.current.dispose();
            if (rendererRef.current.domElement.parentNode) {
                rendererRef.current.domElement.parentNode.removeChild(rendererRef.current.domElement);
            }
            rendererRef.current = null;
        }
        if (controlsRef.current) {
            controlsRef.current.dispose();
            controlsRef.current = null;
        }
    };
  }, [isOpen, sceneImageUrl, productImageUrl, placement]);

  if (!isOpen) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div 
        className="bg-zinc-800 rounded-xl shadow-2xl w-full max-w-4xl h-[80vh] relative transform transition-all flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="document"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-zinc-300 transition-colors z-10"
          aria-label="Close modal"
        >
          <CloseIcon />
        </button>
        <div className="absolute top-4 left-4 text-white text-sm bg-black/50 px-3 py-1.5 rounded-lg z-10">
            <p>Drag to rotate, scroll to zoom</p>
        </div>
        <div ref={mountRef} className="w-full h-full rounded-xl overflow-hidden"></div>
      </div>
    </div>
  );
};

export default ThreeDViewModal;
