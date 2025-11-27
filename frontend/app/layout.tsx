import '../globals.css';
import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
    title: 'Plat2Reality - 2D to 3D Floor Plan Converter',
    description: 'Upload a floor plan and instantly view a 3D model in your browser. Transform 2D architectural drawings into interactive 3D visualizations.',
    keywords: 'floor plan, 3D model, architecture, visualization, converter',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="h-full bg-background">
            <body className="h-full flex flex-col">
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 3000,
                        style: {
                            background: '#363636',
                            color: '#fff',
                        },
                        success: {
                            duration: 3000,
                            iconTheme: {
                                primary: '#4ade80',
                                secondary: '#fff',
                            },
                        },
                    }}
                />
                <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="bg-white/20 p-2 rounded-lg">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold">Plat2Reality</h1>
                                <p className="text-xs text-blue-100">2D Floor Plans → 3D Models</p>
                            </div>
                        </div>
                        <div className="text-sm text-blue-100">
                            <span className="hidden md:inline">Powered by AI & Computer Vision</span>
                        </div>
                    </div>
                </header>
                <main className="flex-1 overflow-hidden">
                    {children}
                </main>
                <footer className="bg-gray-800 text-gray-300 p-3 text-center text-sm border-t border-gray-700">
                    <p>© {new Date().getFullYear()} Plat2Reality. Built with Next.js, Three.js & FastAPI</p>
                </footer>
            </body>
        </html>
    );
}

