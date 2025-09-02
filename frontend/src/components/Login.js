import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Dice6, Shield, Sword, Wand2 } from 'lucide-react';

const Login = ({ setUser }) => {
  const handleLogin = () => {
    const currentUrl = window.location.origin;
    const redirectUrl = `${currentUrl}/profile`;
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Floating decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 text-amber-200 dark:text-amber-900 opacity-20">
          <Dice6 size={120} />
        </div>
        <div className="absolute top-3/4 right-1/4 text-red-200 dark:text-red-900 opacity-20">
          <Shield size={100} />
        </div>
        <div className="absolute top-1/2 left-1/6 text-orange-200 dark:text-orange-900 opacity-20">
          <Sword size={80} />
        </div>
        <div className="absolute bottom-1/4 right-1/6 text-purple-200 dark:text-purple-900 opacity-20">
          <Wand2 size={90} />
        </div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <Card className="glass dark:glass-dark shadow-2xl animate-fade-in">
          <CardHeader className="text-center space-y-6">
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg">
              <Dice6 className="w-10 h-10 text-white" />
            </div>
            <div>
              <CardTitle className="text-3xl font-fantasy text-slate-800 dark:text-slate-100 mb-2">
                SRD Character Sheet
              </CardTitle>
              <CardDescription className="text-lg font-text text-slate-600 dark:text-slate-400">
                Create and manage your D&D 2024 characters
              </CardDescription>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <p className="text-sm font-text text-slate-600 dark:text-slate-400">
                Ready to begin your adventure? Sign in to access your character sheets and create legendary heroes.
              </p>
              
              <Button 
                onClick={handleLogin}
                className="w-full btn-fantasy text-white font-semibold py-3 text-lg hover:scale-105 transition-transform"
              >
                <Shield className="w-5 h-5 mr-2" />
                Sign in with Google
              </Button>
            </div>

            <div className="text-center pt-4 border-t border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-text">
                Content derived from the D&D 2024 SRD.
                <br />
                Not affiliated with Wizards of the Coast.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Feature highlights */}
        <div className="mt-8 grid grid-cols-2 gap-4 text-center">
          <div className="glass dark:glass-dark rounded-lg p-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Dice6 className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Auto Calculations</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Modifiers & bonuses</p>
          </div>
          <div className="glass dark:glass-dark rounded-lg p-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Secure Storage</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Cloud saved sheets</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;