import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class AssetLoader {
    private static loader = new GLTFLoader();
    private static textureLoader = new THREE.TextureLoader();
    private static cache = new Map<string, THREE.Group | THREE.Texture>();

    /**
     * Load a 3D model from a URL (GLTF/GLB)
     */
    static async loadModel(url: string): Promise<THREE.Group> {
        if (this.cache.has(url)) {
            return (this.cache.get(url) as THREE.Group).clone();
        }

        return new Promise((resolve, reject) => {
            this.loader.load(
                url,
                (gltf) => {
                    this.cache.set(url, gltf.scene);
                    resolve(gltf.scene.clone());
                },
                undefined,
                (error) => reject(error)
            );
        });
    }

    /**
     * Load a texture from a URL
     */
    static async loadTexture(url: string): Promise<THREE.Texture> {
        if (this.cache.has(url)) {
            return this.cache.get(url) as THREE.Texture;
        }

        return new Promise((resolve, reject) => {
            this.textureLoader.load(
                url,
                (texture) => {
                    this.cache.set(url, texture);
                    resolve(texture);
                },
                undefined,
                (error) => reject(error)
            );
        });
    }

    /**
     * Preload a list of assets
     */
    static async preloadAssets(urls: string[]) {
        const promises = urls.map(url => {
            if (url.endsWith('.glb') || url.endsWith('.gltf')) {
                return this.loadModel(url);
            } else {
                return this.loadTexture(url);
            }
        });
        await Promise.all(promises);
    }
}
