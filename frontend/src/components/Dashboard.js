import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Badge } from './ui/badge';
import { useTheme } from './ThemeProvider';
import { 
  Plus, 
  User, 
  LogOut, 
  Settings, 
  Dice6, 
  Eye, 
  Edit, 
  Copy, 
  Trash2, 
  Share2,
  Moon,
  Sun,
  MoreVertical,
  Sword,
  Shield
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user, logout }) => {
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newCharacterName, setNewCharacterName] = useState('');
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    fetchCharacters();
  }, []);

  const fetchCharacters = async () => {
    try {
      const response = await axios.get(`${API}/characters`);
      setCharacters(response.data);
    } catch (error) {
      console.error('Error fetching characters:', error);
      toast.error('Failed to load characters');
    } finally {
      setLoading(false);
    }
  };

  const createCharacter = async () => {
    if (!newCharacterName.trim()) {
      toast.error('Please enter a character name');
      return;
    }

    try {
      const response = await axios.post(`${API}/characters`, {
        name: newCharacterName,
        race: '',
        character_class: '',
        level: 1
      });

      setCharacters([...characters, response.data]);
      setNewCharacterName('');
      setShowCreateDialog(false);
      toast.success('Character created successfully!');
      navigate(`/character/${response.data.id}`);
    } catch (error) {
      console.error('Error creating character:', error);
      toast.error('Failed to create character');
    }
  };

  const duplicateCharacter = async (characterId) => {
    try {
      const response = await axios.post(`${API}/characters/${characterId}/duplicate`);
      setCharacters([...characters, response.data]);
      toast.success('Character duplicated successfully!');
    } catch (error) {
      console.error('Error duplicating character:', error);
      toast.error('Failed to duplicate character');
    }
  };

  const deleteCharacter = async (characterId) => {
    if (!window.confirm('Are you sure you want to delete this character?')) {
      return;
    }

    try {
      await axios.delete(`${API}/characters/${characterId}`);
      setCharacters(characters.filter(c => c.id !== characterId));
      toast.success('Character deleted successfully');
    } catch (error) {
      console.error('Error deleting character:', error);
      toast.error('Failed to delete character');
    }
  };

  const shareCharacter = (characterId) => {
    const shareUrl = `${window.location.origin}/character/${characterId}/public`;
    navigator.clipboard.writeText(shareUrl);
    toast.success('Share link copied to clipboard!');
  };

  const getCharacterLevel = (character) => {
    return character.level || 1;
  };

  const getCharacterClass = (character) => {
    return character.character_class || 'Adventurer';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading your characters...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 glass dark:glass-dark backdrop-blur-md border-b border-white/20 dark:border-slate-700/20">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center">
              <Dice6 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-fantasy font-bold text-slate-800 dark:text-slate-100">
                Character Sheets
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Welcome back, {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="hover:bg-white/20 dark:hover:bg-slate-800/20"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </Button>

            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="btn-fantasy text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  New Character
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="font-fantasy">Create New Character</DialogTitle>
                  <DialogDescription>
                    Enter a name for your new D&D character.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <Input
                    placeholder="Character name"
                    value={newCharacterName}
                    onChange={(e) => setNewCharacterName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && createCharacter()}
                    className="focus-ring"
                  />
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={createCharacter} className="btn-fantasy text-white">
                      Create Character
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hover:bg-white/20 dark:hover:bg-slate-800/20">
                  <User className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {characters.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sword className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-2xl font-fantasy font-bold text-slate-800 dark:text-slate-100 mb-4">
              No Characters Yet
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
              Your adventure begins here! Create your first D&D character and start building legendary stories.
            </p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="btn-fantasy text-white px-8 py-3"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Your First Character
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {characters.map((character) => (
              <Card key={character.id} className="card-hover glass dark:glass-dark group">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="font-fantasy text-lg text-slate-800 dark:text-slate-100 mb-1">
                        {character.name}
                      </CardTitle>
                      <CardDescription className="font-text">
                        Level {getCharacterLevel(character)} {getCharacterClass(character)}
                        {character.race && ` • ${character.race}`}
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20 dark:hover:bg-slate-800/20"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate(`/character/${character.id}`)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(`/character/${character.id}/public`)}>
                          <Eye className="w-4 h-4 mr-2" />
                          View Public
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => shareCharacter(character.id)}>
                          <Share2 className="w-4 h-4 mr-2" />
                          Share Link
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => duplicateCharacter(character.id)}>
                          <Copy className="w-4 h-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => deleteCharacter(character.id)}
                          className="text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {/* Stats Preview */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-amber-100 dark:bg-amber-900/30 rounded p-2">
                        <div className="text-xs text-slate-600 dark:text-slate-400">HP</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100">{character.hp || 0}</div>
                      </div>
                      <div className="bg-blue-100 dark:bg-blue-900/30 rounded p-2">
                        <div className="text-xs text-slate-600 dark:text-slate-400">AC</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100">{character.ac || 10}</div>
                      </div>
                      <div className="bg-green-100 dark:bg-green-900/30 rounded p-2">
                        <div className="text-xs text-slate-600 dark:text-slate-400">Speed</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100">{character.speed || 30}</div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => navigate(`/character/${character.id}`)}
                        className="font-medium"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/character/${character.id}/public`)}
                        className="font-medium"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                    </div>

                    {/* Last updated */}
                    <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      Updated {new Date(character.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;