import React, { useState, useEffect } from 'react';
import { NavBar } from '../components/NavBar';
import { useLocation } from 'react-router-dom';

interface MainLayoutProps {
    children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
    const [showNavBar, setShowNavBar] = useState(false);
    const location = useLocation();

    const hideNavRoutes = ['/contacts/select', '/test', '/onboarding'];
    const isNavHiddenRoute = hideNavRoutes.includes(location.pathname);

    useEffect(() => {
        // Check if user is onboarded
        const isOnboarded = localStorage.getItem('guardian_onboarded') === 'true';
        setShowNavBar(isOnboarded);

        // Listen for storage changes (when onboarding completes)
        const handleStorage = () => {
            const onboarded = localStorage.getItem('guardian_onboarded') === 'true';
            setShowNavBar(onboarded);
        };

        window.addEventListener('storage', handleStorage);

        // Also check on interval for same-tab changes
        const interval = setInterval(() => {
            const onboarded = localStorage.getItem('guardian_onboarded') === 'true';
            if (onboarded !== showNavBar) {
                setShowNavBar(onboarded);
            }
        }, 500);

        return () => {
            window.removeEventListener('storage', handleStorage);
            clearInterval(interval);
        };
    }, [showNavBar]);

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-background">
            <main className="flex-1 overflow-y-auto w-full relative">
                {children}
            </main>

            {showNavBar && !isNavHiddenRoute && (
                <div className="w-full shrink-0">
                    <NavBar />
                </div>
            )}
        </div>
    );
};

export default MainLayout;
