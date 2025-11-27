import * as THREE from 'three';
import { GLTFExporter } from 'three-stdlib';

export class GLBExporter {
    private exporter: GLTFExporter;

    constructor() {
        this.exporter = new GLTFExporter();
    }

    /**
     * Export a Three.js scene to GLB format, keeping only floors and walls
     */
    async exportSceneToGLB(scene: THREE.Group, filename: string = 'floor-plan.glb'): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                // Clone the scene to avoid modifying the original
                const sceneClone = scene.clone(true);

                // Remove non-essential elements (ceilings, furniture, doors, windows)
                this.removeNonEssentialElements(sceneClone);

                // Export options
                const options = {
                    binary: true, // Export as GLB (binary)
                    onlyVisible: true,
                    truncateDrawRange: true,
                };

                // Export the scene
                this.exporter.parse(
                    sceneClone,
                    (result) => {
                        if (result instanceof ArrayBuffer) {
                            this.downloadGLB(result, filename);
                            resolve();
                        } else {
                            reject(new Error('Export did not return ArrayBuffer'));
                        }
                    },
                    (error) => {
                        console.error('GLB export error:', error);
                        reject(error);
                    },
                    options
                );
            } catch (error) {
                console.error('GLB export failed:', error);
                reject(error);
            }
        });
    }

    /**
     * Remove non-essential elements from the scene (ceilings, furniture, doors, windows)
     * Keep only floors and walls
     */
    private removeNonEssentialElements(scene: THREE.Group): void {
        const objectsToRemove: THREE.Object3D[] = [];

        scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                const geometry = object.geometry;
                const worldPosition = new THREE.Vector3();
                object.getWorldPosition(worldPosition);

                // Remove ceilings (horizontal planes at height > 5)
                if (geometry instanceof THREE.PlaneGeometry) {
                    if (worldPosition.y > 5 && Math.abs(object.rotation.x - Math.PI / 2) < 0.1) {
                        objectsToRemove.push(object);
                        return;
                    }
                }

                // Remove furniture (identified by position.y > 0 and < 5, and not being walls/floors)
                // Furniture typically has y position at half its height (e.g., 1-3 feet)
                if (worldPosition.y > 0.5 && worldPosition.y < 5) {
                    // Check if it's a box or cylinder (furniture geometry)
                    if (geometry instanceof THREE.BoxGeometry ||
                        geometry instanceof THREE.CylinderGeometry) {
                        objectsToRemove.push(object);
                        return;
                    }
                }

                // Remove doors and windows (typically thin boxes or planes at specific heights)
                // Doors are usually at y = 3.5-4.5, windows at y = 5
                if (geometry instanceof THREE.BoxGeometry) {
                    const box = geometry.boundingBox;
                    if (!box) {
                        geometry.computeBoundingBox();
                    }
                    if (geometry.boundingBox) {
                        const size = new THREE.Vector3();
                        geometry.boundingBox.getSize(size);

                        // Very thin geometry (thickness < 0.5) at mid-height = door/window
                        const minDimension = Math.min(size.x, size.y, size.z);
                        if (minDimension < 0.5 && worldPosition.y > 2 && worldPosition.y < 6) {
                            objectsToRemove.push(object);
                            return;
                        }
                    }
                }

                // Remove window planes (transparent planes at height ~5)
                if (geometry instanceof THREE.PlaneGeometry && worldPosition.y > 4 && worldPosition.y < 6) {
                    const material = object.material as THREE.MeshStandardMaterial;
                    if (material && material.transparent) {
                        objectsToRemove.push(object);
                        return;
                    }
                }
            }
        });

        // Remove identified objects
        objectsToRemove.forEach((obj) => {
            if (obj.parent) {
                obj.parent.remove(obj);
            }
        });

        console.log(`Removed ${objectsToRemove.length} non-essential element(s) from export (ceilings, furniture, doors, windows)`);
        console.log('Export contains only floors and walls');
    }

    /**
     * Trigger browser download of the GLB file
     */
    private downloadGLB(arrayBuffer: ArrayBuffer, filename: string): void {
        const blob = new Blob([arrayBuffer], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();

        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }
}

export const glbExporter = new GLBExporter();
