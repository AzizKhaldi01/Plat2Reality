export interface DesignConfig {
    style: string;
    palette: string[];
    materials: {
        walls: string;
        floor: string;
        furniture_primary: string;
        furniture_secondary: string;
    };
}

export const STYLE_PRESETS: Record<string, DesignConfig> = {
    modern: {
        style: 'Modern Minimalist',
        palette: ['#FFFFFF', '#333333', '#CCCCCC'],
        materials: {
            walls: '#F5F5F5',
            floor: '#424242',
            furniture_primary: '#212121',
            furniture_secondary: '#757575'
        }
    },
    scandinavian: {
        style: 'Scandinavian',
        palette: ['#F5F5DC', '#8B7355', '#4A4A4A'],
        materials: {
            walls: '#FAF9F6',
            floor: '#D2B48C',
            furniture_primary: '#8D6E63',
            furniture_secondary: '#A1887F'
        }
    },
    industrial: {
        style: 'Industrial',
        palette: ['#3E2723', '#263238', '#BCAAA4'],
        materials: {
            walls: '#9E9E9E', // Concrete-ish
            floor: '#3E2723', // Dark wood
            furniture_primary: '#263238', // Metal/Dark
            furniture_secondary: '#5D4037' // Leather
        }
    },
    bohemian: {
        style: 'Bohemian',
        palette: ['#D84315', '#F9A825', '#00695C'],
        materials: {
            walls: '#FFF3E0',
            floor: '#8D6E63',
            furniture_primary: '#D84315',
            furniture_secondary: '#00695C'
        }
    }
};

export class DesignManager {
    static async processDesignPrompt(prompt: string): Promise<DesignConfig> {
        // Mock AI processing
        // In reality, this would call an LLM API
        console.log(`Processing design prompt: "${prompt}"`);

        const lowerPrompt = prompt.toLowerCase();

        // Simple keyword matching for mock
        if (lowerPrompt.includes('modern') || lowerPrompt.includes('minimal')) {
            return STYLE_PRESETS.modern;
        }
        if (lowerPrompt.includes('scandi') || lowerPrompt.includes('nordic')) {
            return STYLE_PRESETS.scandinavian;
        }
        if (lowerPrompt.includes('industrial') || lowerPrompt.includes('loft')) {
            return STYLE_PRESETS.industrial;
        }
        if (lowerPrompt.includes('boho') || lowerPrompt.includes('eclectic')) {
            return STYLE_PRESETS.bohemian;
        }

        // Default if no match
        return {
            style: 'Custom',
            palette: ['#FFFFFF', '#AAAAAA', '#555555'],
            materials: {
                walls: '#FFFFFF',
                floor: '#E0E0E0',
                furniture_primary: '#607D8B',
                furniture_secondary: '#90A4AE'
            }
        };
    }
}
