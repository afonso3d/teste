import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { useTheme } from './ThemeProvider';
import { 
  ArrowLeft, 
  Save, 
  Share2, 
  Copy, 
  Dice6, 
  User,
  LogOut,
  Moon,
  Sun,
  Shield,
  Sword,
  Zap,
  Heart,
  Eye,
  Plus,
  X
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CharacterSheet = ({ user, logout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const [character, setCharacter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [srdData, setSrdData] = useState({
    skills: [],
    equipment: [],
    spells: []
  });

  // Auto-save functionality
  const [hasChanges, setHasChanges] = useState(false);
  const [saveTimeout, setSaveTimeout] = useState(null);

  useEffect(() => {
    fetchCharacter();
    fetchSRDData();
  }, [id]);

  // Auto-save effect
  useEffect(() => {
    if (hasChanges && character) {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      
      const timeout = setTimeout(() => {
        saveCharacter();
      }, 2000); // Auto-save after 2 seconds of inactivity
      
      setSaveTimeout(timeout);
    }

    return () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
    };
  }, [hasChanges, character]);

  const fetchCharacter = async () => {
    try {
      const response = await axios.get(`${API}/characters/${id}`);
      setCharacter(response.data);
    } catch (error) {
      console.error('Error fetching character:', error);
      toast.error('Failed to load character');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchSRDData = async () => {
    try {
      const [skillsRes, equipmentRes, spellsRes] = await Promise.all([
        axios.get(`${API}/srd/skills`),
        axios.get(`${API}/srd/equipment`),
        axios.get(`${API}/srd/spells`)
      ]);

      setSrdData({
        skills: skillsRes.data,
        equipment: equipmentRes.data,
        spells: spellsRes.data
      });
    } catch (error) {
      console.error('Error fetching SRD data:', error);
    }
  };

  const updateCharacter = useCallback((updates) => {
    setCharacter(prev => ({ ...prev, ...updates }));
    setHasChanges(true);
  }, []);

  const saveCharacter = async () => {
    if (!character) return;

    setSaving(true);
    try {
      await axios.put(`${API}/characters/${id}`, character);
      setHasChanges(false);
      toast.success('Character saved!');
    } catch (error) {
      console.error('Error saving character:', error);
      toast.error('Failed to save character');
    } finally {
      setSaving(false);
    }
  };

  const shareCharacter = () => {
    const shareUrl = `${window.location.origin}/character/${id}/public`;
    navigator.clipboard.writeText(shareUrl);
    toast.success('Share link copied to clipboard!');
  };

  // Helper functions
  const getAbilityModifier = (score) => {
    return Math.floor((score - 10) / 2);
  };

  const getProficiencyBonus = (level) => {
    if (level <= 4) return 2;
    if (level <= 8) return 3;
    if (level <= 12) return 4;
    if (level <= 16) return 5;
    return 6;
  };

  const getSkillModifier = (skill) => {
    if (!character || !character.ability_scores) return 0;
    
    const abilityMod = getAbilityModifier(character.ability_scores[skill.ability]);
    const profBonus = character.proficient_skills.includes(skill.name) ? getProficiencyBonus(character.level) : 0;
    return abilityMod + profBonus;
  };

  const getInitiative = () => {
    return character?.ability_scores ? getAbilityModifier(character.ability_scores.DEX) : 0;
  };

  const toggleSkillProficiency = (skillName) => {
    const currentSkills = character.proficient_skills || [];
    const newSkills = currentSkills.includes(skillName)
      ? currentSkills.filter(s => s !== skillName)
      : [...currentSkills, skillName];
    
    updateCharacter({ proficient_skills: newSkills });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading character...</p>
        </div>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 dark:text-slate-400">Character not found</p>
          <Button onClick={() => navigate('/dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 glass dark:glass-dark backdrop-blur-md border-b border-white/20 dark:border-slate-700/20">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate('/dashboard')}
              className="hover:bg-white/20 dark:hover:bg-slate-800/20"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            
            <div>
              <h1 className="text-xl font-fantasy font-bold text-slate-800 dark:text-slate-100">
                {character.name}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Level {character.level} {character.character_class || 'Adventurer'}
                {character.race && ` • ${character.race}`}
              </p>
            </div>

            {(saving || hasChanges) && (
              <div className="flex items-center space-x-2 text-sm">
                {saving ? (
                  <div className="flex items-center text-amber-600">
                    <div className="spinner mr-2"></div>
                    Saving...
                  </div>
                ) : (
                  <div className="text-slate-600 dark:text-slate-400">
                    Unsaved changes
                  </div>
                )}
              </div>
            )}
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

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/character/${id}/public`)}
              className="hover:bg-white/20 dark:hover:bg-slate-800/20"
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={shareCharacter}
              className="hover:bg-white/20 dark:hover:bg-slate-800/20"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>

            <Button
              onClick={saveCharacter}
              disabled={saving || !hasChanges}
              className="btn-fantasy text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>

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
        <Tabs defaultValue="basics" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-5">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="abilities">Abilities</TabsTrigger>
            <TabsTrigger value="skills">Skills</TabsTrigger>
            <TabsTrigger value="equipment">Equipment</TabsTrigger>
            <TabsTrigger value="spells">Spells</TabsTrigger>
          </TabsList>

          {/* Basics Tab */}
          <TabsContent value="basics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="glass dark:glass-dark">
                <CardHeader>
                  <CardTitle className="font-fantasy">Character Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="name">Character Name</Label>
                      <Input
                        id="name"
                        value={character.name}
                        onChange={(e) => updateCharacter({ name: e.target.value })}
                        className="focus-ring"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="race">Race</Label>
                        <Input
                          id="race"
                          value={character.race}
                          onChange={(e) => updateCharacter({ race: e.target.value })}
                          placeholder="Human, Elf, etc."
                          className="focus-ring"
                        />
                      </div>
                      <div>
                        <Label htmlFor="class">Class</Label>
                        <Input
                          id="class"
                          value={character.character_class}
                          onChange={(e) => updateCharacter({ character_class: e.target.value })}
                          placeholder="Fighter, Wizard, etc."
                          className="focus-ring"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="level">Level</Label>
                      <Input
                        id="level"
                        type="number"
                        min="1"
                        max="20"
                        value={character.level}
                        onChange={(e) => updateCharacter({ level: parseInt(e.target.value) || 1 })}
                        className="focus-ring"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass dark:glass-dark">
                <CardHeader>
                  <CardTitle className="font-fantasy">Combat Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="hp">Hit Points</Label>
                      <Input
                        id="hp"
                        type="number"
                        min="0"
                        value={character.hp}
                        onChange={(e) => updateCharacter({ hp: parseInt(e.target.value) || 0 })}
                        className="focus-ring"
                      />
                    </div>
                    <div>
                      <Label htmlFor="ac">Armor Class</Label>
                      <Input
                        id="ac"
                        type="number"
                        min="0"
                        value={character.ac}
                        onChange={(e) => updateCharacter({ ac: parseInt(e.target.value) || 10 })}
                        className="focus-ring"
                      />
                    </div>
                    <div>
                      <Label htmlFor="speed">Speed</Label>
                      <Input
                        id="speed"
                        type="number"
                        min="0"
                        value={character.speed}
                        onChange={(e) => updateCharacter({ speed: parseInt(e.target.value) || 30 })}
                        className="focus-ring"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div className="bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 rounded-lg p-4">
                        <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Initiative</div>
                        <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                          {getInitiative() >= 0 ? '+' : ''}{getInitiative()}
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-lg p-4">
                        <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Proficiency</div>
                        <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                          +{getProficiencyBonus(character.level)}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="glass dark:glass-dark">
              <CardHeader>
                <CardTitle className="font-fantasy">Notes</CardTitle>
                <CardDescription>
                  Add backstory, personality traits, or other important details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={character.notes}
                  onChange={(e) => updateCharacter({ notes: e.target.value })}
                  placeholder="Write about your character's background, personality, goals, or any other notes..."
                  className="min-h-[150px] font-text focus-ring"
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Abilities Tab */}
          <TabsContent value="abilities">
            <Card className="glass dark:glass-dark">
              <CardHeader>
                <CardTitle className="font-fantasy">Ability Scores</CardTitle>
                <CardDescription>
                  Set your character's core ability scores (8-20)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map((ability) => {
                    const score = character.ability_scores[ability];
                    const modifier = getAbilityModifier(score);
                    
                    return (
                      <div key={ability} className="ability-score-box">
                        <div className="text-lg font-fantasy font-bold text-slate-800 dark:text-slate-100 mb-2">
                          {ability}
                        </div>
                        <Input
                          type="number"
                          min="1"
                          max="30"
                          value={score}
                          onChange={(e) => updateCharacter({
                            ability_scores: {
                              ...character.ability_scores,
                              [ability]: parseInt(e.target.value) || 10
                            }
                          })}
                          className="text-center text-xl font-bold mb-2 focus-ring"
                        />
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          Modifier: {modifier >= 0 ? '+' : ''}{modifier}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Skills Tab */}
          <TabsContent value="skills">
            <Card className="glass dark:glass-dark">
              <CardHeader>
                <CardTitle className="font-fantasy">Skills</CardTitle>
                <CardDescription>
                  Select skills your character is proficient in
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {srdData.skills.map((skill) => {
                    const modifier = getSkillModifier(skill);
                    const isProficient = character.proficient_skills.includes(skill.name);
                    
                    return (
                      <div key={skill.name} className="skill-row flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={isProficient}
                            onCheckedChange={() => toggleSkillProficiency(skill.name)}
                          />
                          <div>
                            <div className="font-medium text-slate-800 dark:text-slate-100">
                              {skill.name}
                            </div>
                            <div className="text-sm text-slate-600 dark:text-slate-400">
                              {skill.ability} • {skill.description}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-800 dark:text-slate-100">
                            {modifier >= 0 ? '+' : ''}{modifier}
                          </div>
                          {isProficient && (
                            <Badge variant="secondary" className="text-xs">
                              Proficient
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Equipment Tab */}
          <TabsContent value="equipment">
            <Card className="glass dark:glass-dark">
              <CardHeader>
                <CardTitle className="font-fantasy">Equipment</CardTitle>
                <CardDescription>
                  Manage your character's gear and possessions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {character.equipment.map((item, index) => (
                    <div key={index} className="equipment-item flex items-center justify-between">
                      <span className="font-medium text-slate-800 dark:text-slate-100">{item}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const newEquipment = character.equipment.filter((_, i) => i !== index);
                          updateCharacter({ equipment: newEquipment });
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/20"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  
                  {character.equipment.length === 0 && (
                    <div className="text-center text-slate-500 dark:text-slate-400 py-8">
                      No equipment added yet
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                  <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Add Equipment</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {srdData.equipment.map((item) => (
                      <Button
                        key={item.name}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!character.equipment.includes(item.name)) {
                            updateCharacter({ equipment: [...character.equipment, item.name] });
                          }
                        }}
                        disabled={character.equipment.includes(item.name)}
                        className="justify-start text-left"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        {item.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Spells Tab */}
          <TabsContent value="spells">
            <Card className="glass dark:glass-dark">
              <CardHeader>
                <CardTitle className="font-fantasy">Spells</CardTitle>
                <CardDescription>
                  Manage your character's known spells
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {character.spells.map((spell, index) => (
                    <div key={index} className="spell-item flex items-center justify-between">
                      <span className="font-medium text-slate-800 dark:text-slate-100">{spell}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const newSpells = character.spells.filter((_, i) => i !== index);
                          updateCharacter({ spells: newSpells });
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/20"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  
                  {character.spells.length === 0 && (
                    <div className="text-center text-slate-500 dark:text-slate-400 py-8">
                      No spells added yet
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                  <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Add Spells</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {srdData.spells.map((spell) => (
                      <Button
                        key={spell.name}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!character.spells.includes(spell.name)) {
                            updateCharacter({ spells: [...character.spells, spell.name] });
                          }
                        }}
                        disabled={character.spells.includes(spell.name)}
                        className="justify-start text-left"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        <div>
                          <div>{spell.name}</div>
                          <div className="text-xs text-slate-500">
                            Level {spell.level} {spell.school}
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default CharacterSheet;