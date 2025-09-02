import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { useTheme } from './ThemeProvider';
import { 
  Dice6, 
  Shield, 
  Sword, 
  Heart, 
  Zap, 
  Eye,
  Moon,
  Sun,
  Share2
} from 'lucide-react';
import { Button } from './ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PublicCharacterSheet = () => {
  const { id } = useParams();
  const { theme, setTheme } = useTheme();
  const [character, setCharacter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [srdData, setSrdData] = useState({
    skills: [],
    equipment: [],
    spells: []
  });

  useEffect(() => {
    fetchCharacter();
    fetchSRDData();
  }, [id]);

  const fetchCharacter = async () => {
    try {
      const response = await axios.get(`${API}/characters/${id}/public`);
      setCharacter(response.data);
    } catch (error) {
      console.error('Error fetching character:', error);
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading character sheet...</p>
        </div>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Dice6 className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-2xl font-fantasy font-bold text-slate-800 dark:text-slate-100 mb-4">
            Character Not Found
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            The character sheet you're looking for doesn't exist or has been removed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <header className="glass dark:glass-dark backdrop-blur-md border-b border-white/20 dark:border-slate-700/20">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Dice6 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-fantasy font-bold text-slate-800 dark:text-slate-100">
                  {character.name}
                </h1>
                <p className="text-lg text-slate-600 dark:text-slate-400">
                  Level {character.level} {character.character_class || 'Adventurer'}
                  {character.race && ` • ${character.race}`}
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
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Combat Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="glass dark:glass-dark text-center">
            <CardContent className="pt-6">
              <Heart className="w-8 h-8 text-red-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{character.hp}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Hit Points</div>
            </CardContent>
          </Card>

          <Card className="glass dark:glass-dark text-center">
            <CardContent className="pt-6">
              <Shield className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{character.ac}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Armor Class</div>
            </CardContent>
          </Card>

          <Card className="glass dark:glass-dark text-center">
            <CardContent className="pt-6">
              <Zap className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{character.speed}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Speed</div>
            </CardContent>
          </Card>

          <Card className="glass dark:glass-dark text-center">
            <CardContent className="pt-6">
              <Eye className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {getInitiative() >= 0 ? '+' : ''}{getInitiative()}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Initiative</div>
            </CardContent>
          </Card>

          <Card className="glass dark:glass-dark text-center">
            <CardContent className="pt-6">
              <Dice6 className="w-8 h-8 text-purple-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                +{getProficiencyBonus(character.level)}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Proficiency</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Ability Scores */}
          <Card className="glass dark:glass-dark">
            <CardHeader>
              <CardTitle className="font-fantasy">Ability Scores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map((ability) => {
                  const score = character.ability_scores[ability];
                  const modifier = getAbilityModifier(score);
                  
                  return (
                    <div key={ability} className="ability-score-box">
                      <div className="text-lg font-fantasy font-bold text-slate-800 dark:text-slate-100 mb-2">
                        {ability}
                      </div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                        {score}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400">
                        {modifier >= 0 ? '+' : ''}{modifier}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="glass dark:glass-dark">
            <CardHeader>
              <CardTitle className="font-fantasy">Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {srdData.skills.map((skill) => {
                  const modifier = getSkillModifier(skill);
                  const isProficient = character.proficient_skills.includes(skill.name);
                  
                  return (
                    <div key={skill.name} className="skill-row flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div>
                          <div className="font-medium text-slate-800 dark:text-slate-100 flex items-center">
                            {skill.name}
                            {isProficient && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                Prof
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            {skill.ability}
                          </div>
                        </div>
                      </div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {modifier >= 0 ? '+' : ''}{modifier}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Equipment and Spells */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Equipment */}
          <Card className="glass dark:glass-dark">
            <CardHeader>
              <CardTitle className="font-fantasy">Equipment</CardTitle>
            </CardHeader>
            <CardContent>
              {character.equipment.length > 0 ? (
                <div className="space-y-2">
                  {character.equipment.map((item, index) => (
                    <div key={index} className="equipment-item">
                      <div className="font-medium text-slate-800 dark:text-slate-100">{item}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-slate-500 dark:text-slate-400 py-8">
                  No equipment listed
                </div>
              )}
            </CardContent>
          </Card>

          {/* Spells */}
          <Card className="glass dark:glass-dark">
            <CardHeader>
              <CardTitle className="font-fantasy">Spells</CardTitle>
            </CardHeader>
            <CardContent>
              {character.spells.length > 0 ? (
                <div className="space-y-2">
                  {character.spells.map((spell, index) => {
                    const spellData = srdData.spells.find(s => s.name === spell);
                    return (
                      <div key={index} className="spell-item">
                        <div className="font-medium text-slate-800 dark:text-slate-100">{spell}</div>
                        {spellData && (
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            Level {spellData.level} {spellData.school}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-slate-500 dark:text-slate-400 py-8">
                  No spells known
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Notes */}
        {character.notes && (
          <Card className="glass dark:glass-dark">
            <CardHeader>
              <CardTitle className="font-fantasy">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-text text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {character.notes}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center pt-8 border-t border-slate-200 dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400 font-text">
            Content derived from the D&D 2024 SRD. Not affiliated with Wizards of the Coast.
            <br />
            Created with SRD Character Sheet Online
          </p>
        </div>
      </main>
    </div>
  );
};

export default PublicCharacterSheet;