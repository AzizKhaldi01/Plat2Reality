/**
 * Wayfair 3D Model API Integration
 * Provides access to production-grade furniture models
 */

export interface WayfairProduct {
    sku: string;
    name: string;
    manufacturer: string;
    price: number;
    url: string;
}

export interface WayfairModel {
    model_id: string;
    glb: string; // URL to GLB file
    obj?: string; // URL to OBJ zip (deprecated)
}

export interface WayfairModelData {
    product: WayfairProduct;
    model: WayfairModel;
}

class WayfairAPIService {
    private readonly DEMO_ENDPOINT = 'https://api.wayfair.com/v1/3dapi/models_demo';
    private readonly REGISTERED_ENDPOINT = 'https://api.wayfair.com/v1/3dapi/models';

    private email?: string;
    private password?: string;
    private useRegistered: boolean = false;

    /**
     * Configure credentials for registered access (200+ models)
     */
    setCredentials(email: string, password: string) {
        this.email = email;
        this.password = password;
        this.useRegistered = true;
    }

    /**
     * Use anonymous demo endpoint (limited models, no auth)
     */
    useDemoMode() {
        this.useRegistered = false;
    }

    /**
     * Fetch all available models
     */
    async fetchModels(page: number = 1): Promise<WayfairModelData[]> {
        const endpoint = this.useRegistered ? this.REGISTERED_ENDPOINT : this.DEMO_ENDPOINT;
        const url = page > 1 ? `${endpoint}?page=${page}` : endpoint;

        const headers: HeadersInit = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        // Add basic auth for registered users
        if (this.useRegistered && this.email && this.password) {
            const auth = btoa(`${this.email}:${this.password}`);
            headers['Authorization'] = `Basic ${auth}`;
        }

        try {
            console.log('Fetching from Wayfair API:', url);
            console.log('Using credentials:', this.email ? 'Yes' : 'No');

            const response = await fetch(url, {
                method: 'GET',
                headers,
                mode: 'cors'
            });

            console.log('Response status:', response.status);

            if (!response.ok) {
                // Handle specific error cases
                if (response.status === 401) {
                    throw new Error('Authentication required. Please login with your Wayfair API credentials.');
                } else if (response.status === 403) {
                    throw new Error('Access forbidden. Please check your credentials.');
                } else if (response.status === 500) {
                    throw new Error('Wayfair API is currently unavailable. Please try again later.');
                }
                throw new Error(`Wayfair API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Raw API response:', data);

            // Check if response is an error array
            if (Array.isArray(data) && data.length > 0 && data[0].code !== undefined) {
                console.error('API returned error:', data[0]);
                throw new Error(data[0].message || 'Wayfair API returned an error');
            }

            // Check if it's a message object
            if (data.message && !Array.isArray(data)) {
                console.error('API returned message:', data.message);
                throw new Error(data.message);
            }

            // Ensure we have an array
            if (!Array.isArray(data)) {
                console.error('Invalid response format:', data);
                throw new Error('Invalid response format from Wayfair API');
            }

            console.log('Successfully fetched', data.length, 'models');
            return data;
        } catch (error) {
            console.error('Failed to fetch Wayfair models:', error);
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Failed to connect to Wayfair API');
        }
    }

    /**
     * Fetch specific models by SKU
     */
    async fetchModelsBySKU(skus: string[]): Promise<WayfairModelData[]> {
        if (!this.useRegistered) {
            throw new Error('SKU filtering requires registered access');
        }

        const skuParams = skus.map(sku => `skus[]=${sku}`).join('&');
        const url = `${this.REGISTERED_ENDPOINT}?${skuParams}`;

        const auth = btoa(`${this.email}:${this.password}`);
        const headers: HeadersInit = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Authorization': `Basic ${auth}`
        };

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers
            });

            if (!response.ok) {
                throw new Error(`Wayfair API error: ${response.status}`);
            }

            const data: WayfairModelData[] = await response.json();
            return data;
        } catch (error) {
            console.error('Failed to fetch Wayfair models by SKU:', error);
            throw error;
        }
    }

    /**
     * Search for furniture by category/type
     * Note: Requires downloading all models and filtering locally
     */
    async searchByCategory(category: string): Promise<WayfairModelData[]> {
        const allModels = await this.fetchModels();

        const categoryLower = category.toLowerCase();
        return allModels.filter(item => {
            const name = item.product.name.toLowerCase();
            return name.includes(categoryLower);
        });
    }

    /**
     * Download GLB file as blob
     */
    async downloadGLB(glbUrl: string): Promise<Blob> {
        const response = await fetch(glbUrl);
        if (!response.ok) {
            throw new Error(`Failed to download GLB: ${response.status}`);
        }
        return await response.blob();
    }
}

export const wayfairAPI = new WayfairAPIService();
