/**
 * Sketchfab 3D Model API Integration
 * Access to 800,000+ free 3D models in GLB format
 * API Documentation: https://sketchfab.com/developers/data-api
 */

export interface SketchfabModel {
    uid: string;
    name: string;
    description: string;
    viewCount: number;
    likeCount: number;
    publishedAt: string;
    thumbnails: {
        images: Array<{
            url: string;
            width: number;
            height: number;
        }>;
    };
    user: {
        username: string;
        displayName: string;
    };
    license: {
        label: string;
        requirements: string;
    };
}

export interface SketchfabDownload {
    gltf: {
        url: string;
        size: number;
    };
}

class SketchfabAPIService {
    private readonly BASE_URL = 'https://api.sketchfab.com/v3';
    private readonly SEARCH_ENDPOINT = `${this.BASE_URL}/search`;
    private readonly MODEL_ENDPOINT = `${this.BASE_URL}/models`;

    /**
     * Search for furniture models
     */
    async searchFurniture(query: string = 'furniture', page: number = 1): Promise<SketchfabModel[]> {
        const params = new URLSearchParams({
            type: 'models',
            q: query,
            downloadable: 'true', // Only downloadable models
            animated: 'false', // Static models only
            sort_by: '-likeCount', // Most liked first
            count: '24', // Results per page
            cursor: ((page - 1) * 24).toString()
        });

        const url = `${this.SEARCH_ENDPOINT}?${params}`;

        try {
            console.log('Searching Sketchfab:', url);

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Sketchfab API error: ${response.status}`);
            }

            const data = await response.json();
            console.log('Sketchfab response:', data);

            return data.results || [];
        } catch (error) {
            console.error('Failed to search Sketchfab:', error);
            throw error;
        }
    }

    /**
     * Get model details including download URL
     */
    async getModelDownload(modelUid: string): Promise<string | null> {
        const url = `${this.MODEL_ENDPOINT}/${modelUid}/download`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                console.warn('Model not downloadable or requires authentication');
                return null;
            }

            const data = await response.json();

            // Return GLTF URL if available
            if (data.gltf && data.gltf.url) {
                return data.gltf.url;
            }

            return null;
        } catch (error) {
            console.error('Failed to get download URL:', error);
            return null;
        }
    }

    /**
     * Get direct viewer URL for embedding
     */
    getViewerUrl(modelUid: string): string {
        return `https://sketchfab.com/models/${modelUid}/embed`;
    }

    /**
     * Get model page URL
     */
    getModelUrl(modelUid: string): string {
        return `https://sketchfab.com/3d-models/${modelUid}`;
    }

    /**
     * Search by category
     */
    async searchByCategory(category: string): Promise<SketchfabModel[]> {
        const categoryQueries: Record<string, string> = {
            'chair': 'chair furniture',
            'table': 'table furniture',
            'bed': 'bed furniture',
            'sofa': 'sofa couch furniture',
            'desk': 'desk furniture',
            'cabinet': 'cabinet furniture',
            'shelf': 'shelf bookshelf furniture'
        };

        const query = categoryQueries[category.toLowerCase()] || `${category} furniture`;
        return this.searchFurniture(query);
    }
}

export const sketchfabAPI = new SketchfabAPIService();
