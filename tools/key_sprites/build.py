#!/usr/bin/env python3
"""Board sprites from Google (Gemini) pose sheets: design/art_replacement_google.md in the Project.

A source picture is a 4x4 grid on magenta (#FF00FF). Rows 1-2 are the front (facing bottom left), rows 3-4 the back (facing top right):
  stand, step, passing, other step / wind-up, strike, hit, down.
Out: game/sprites/key/<race>/{ally,enemy}/<look>.png, the same 4x4 grid in 300 px cells. The point between the feet of every pose
sits at ANCHOR in its cell; sprites.js puts that point on the hex centre. The enemy sheet turns the grey-blue cloth red.
Run: python3 tools/key_sprites/build.py [race or race/look ...]
"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'sprites', 'key')
CELL, ANCHOR, TALL = 300, (150, 252), 240          # TALL: height of the standing front figure in the cell
LOOKS = {
    ('wood_elf', 'warrior_f'): {'src': 'wood_elf_warrior_f.jpg', 'swap': {(1, 0): 'wood_elf_warrior_f_windup.png'}},
    ('wood_elf', 'necro'): {'src': 'wood_elf_necro.jpg', 'cloth': 'coat', 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'necro_f'): {'src': 'wood_elf_necro_f.jpg', 'cloth': 'coat', 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'enchanter_m'): {'src': 'wood_elf_enchanter_m.jpg', 'cloth': 'tan', 'sat': 9, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'enchanter'): {'src': 'wood_elf_enchanter.jpg', 'cloth': 'loden', 'sat': 9, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'paladin'): {'src': 'wood_elf_paladin.jpg', 'bit': 60},
    ('wood_elf', 'paladin_f'): {'src': 'wood_elf_paladin_f.jpg', 'bit': 60},
    ('wood_elf', 'ranger'): {'src': 'wood_elf_ranger.jpg', 'cloth': 'forest', 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'ranger_f'): {'src': 'wood_elf_ranger_f.jpg', 'cloth': 'tan', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'assassin'): {'src': 'wood_elf_assassin.jpg', 'bit': 60},
    ('wood_elf', 'assassin_f'): {'src': 'wood_elf_assassin_f.jpg', 'bit': 60},
    ('wood_elf', 'blood_knight'): {'src': 'wood_elf_blood_knight.jpg', 'bit': 60},
    ('wood_elf', 'blood_knight_f'): {'src': 'wood_elf_blood_knight_f.jpg', 'bit': 60},
    ('wood_elf', 'warlord'): {'src': 'wood_elf_warlord.jpg', 'bit': 60},
    ('wood_elf', 'warlord_f'): {'src': 'wood_elf_warlord_f.jpg', 'bit': 60},
    ('wood_elf', 'warden'): {'src': 'wood_elf_warden.jpg', 'cloth': 'tunic', 'teal': True, 'both': True, 'bit': 60, 'head': 40},
    ('wood_elf', 'warden_f'): {'src': 'wood_elf_warden_f.jpg', 'cloth': 'tunic', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'beastlord'): {'src': 'wood_elf_beastlord.jpg', 'tall': 247, 'cloth': 'tunic', 'teal': True, 'both': True, 'bit': 60, 'head': 70},
    ('wood_elf', 'beastlord_f'): {'src': 'wood_elf_beastlord_f.jpg', 'tall': 247, 'cloth': 'tunic', 'teal': True, 'both': True, 'bit': 60, 'head': 70},
    ('wood_elf', 'siegebreaker'): {'src': 'wood_elf_siegebreaker.jpg', 'bit': 60},
    ('wood_elf', 'siegebreaker_f'): {'src': 'wood_elf_siegebreaker_f.jpg', 'bit': 60},
    ('wood_elf', 'shadowknight'): {'src': 'wood_elf_shadowknight.jpg', 'sat': 20, 'bit': 60},
    ('wood_elf', 'shadowknight_f'): {'src': 'wood_elf_shadowknight_f.jpg', 'bit': 60},
    ('wood_elf', 'shadowmage'): {'src': 'wood_elf_shadowmage.jpg', 'bit': 60},
    ('wood_elf', 'shadowmage_f'): {'src': 'wood_elf_shadowmage_f.jpg', 'bit': 60},
    ('wood_elf', 'songweaver_m'): {'src': 'wood_elf_songweaver_m.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('wood_elf', 'songweaver'): {'src': 'wood_elf_songweaver.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('wood_elf', 'spellbow'): {'src': 'wood_elf_spellbow.jpg', 'cloth': 'leather', 'sat': 14, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'spellbow_f'): {'src': 'wood_elf_spellbow_f.jpg', 'cloth': 'leather', 'sat': 14, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'inquisitor'): {'src': 'wood_elf_inquisitor.jpg', 'cloth': 'coat', 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'inquisitor_f'): {'src': 'wood_elf_inquisitor_f.jpg', 'cloth': 'coat', 'both': True, 'bit': 60, 'head': 0, 'swap': {(0, 0): 'wood_elf_inquisitor_f_stand.png'}},
    ('wood_elf', 'stormcaller'): {'src': 'wood_elf_stormcaller.jpg', 'cloth': 'slate', 'bit': 60},
    ('wood_elf', 'stormcaller_f'): {'src': 'wood_elf_stormcaller_f.jpg', 'cloth': 'slate', 'bit': 60},
    ('wood_elf', 'ascetic'): {'src': 'wood_elf_ascetic.jpg', 'tall': 238, 'cloth': 'greysash'},
    ('wood_elf', 'ascetic_f'): {'src': 'wood_elf_ascetic_f.jpg', 'tall': 246, 'cloth': 'greysash'},
    ('wood_elf', 'zen_archer'): {'src': 'wood_elf_zen_archer.jpg', 'cloth': 'slate', 'head': 0},
    ('wood_elf', 'zen_archer_f'): {'src': 'wood_elf_zen_archer_f.jpg', 'cloth': 'slate', 'head': 60},
    ('wood_elf', 'warrior'): {'src': 'wood_elf_warrior.jpg', 'sat': 12, 'teal': True, 'bit': 60},
    ('wood_elf', 'squire_f'): {'src': 'wood_elf_squire_f.jpg', 'bit': 60},
    ('wood_elf', 'scout'): {'src': 'wood_elf_scout.jpg', 'cloth': 'cloak', 'sat': 6, 'teal': True, 'both': True, 'bit': 60, 'head': 14},
    ('wood_elf', 'squire'): {'src': 'wood_elf_squire.jpg', 'cloth': 'tunic', 'sat': 6, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'scout_f'): {'src': 'wood_elf_scout_f.jpg', 'cloth': 'forest', 'sat': 6, 'teal': True, 'both': True, 'bit': 60, 'head': 14},
    ('wood_elf', 'acolyte'): {'src': 'wood_elf_acolyte.jpg', 'cloth': 'loden', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'acolyte_f'): {'src': 'wood_elf_acolyte_f.jpg', 'cloth': 'linen', 'teal': True, 'both': True, 'bit': 60, 'head': 14},
    ('wood_elf', 'apprentice'): {'src': 'wood_elf_apprentice.jpg', 'cloth': 'coat', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'apprentice_f'): {'src': 'wood_elf_apprentice_f.jpg', 'cloth': 'tan', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'archer'): {'src': 'wood_elf_archer.jpg', 'cloth': 'forest', 'teal': True, 'both': True, 'bit': 60, 'head': 30},
    ('wood_elf', 'archer_f'): {'src': 'wood_elf_archer_f.jpg', 'cloth': 'forest', 'teal': True, 'both': True, 'bit': 60, 'head': 50},
    ('wood_elf', 'sentinel'): {'src': 'wood_elf_sentinel.jpg', 'sat': 14, 'teal': True, 'bit': 60},
    ('wood_elf', 'sentinel_f'): {'src': 'wood_elf_sentinel_f.jpg', 'sat': 14, 'teal': True, 'bit': 60},
    ('wood_elf', 'bulwark'): {'src': 'wood_elf_bulwark.jpg', 'cloth': 'skirt', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'bulwark_f'): {'src': 'wood_elf_bulwark_f.jpg', 'sat': 14, 'teal': True, 'bit': 60},
    ('wood_elf', 'rogue'): {'src': 'wood_elf_rogue.jpg', 'cloth': 'tunic', 'sat': 14, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'rogue_f'): {'src': 'wood_elf_rogue_f.jpg', 'cloth': 'coat', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'monk'): {'src': 'wood_elf_monk.jpg', 'cloth': 'greysash', 'head': 0},
    ('wood_elf', 'monk_f'): {'src': 'wood_elf_monk_f.jpg', 'cloth': 'linen', 'sat': 6, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'berserker'): {'src': 'wood_elf_berserker.jpg', 'tall': 242, 'cloth': 'coat', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'berserker_f'): {'src': 'wood_elf_berserker_f.jpg', 'cloth': 'coat', 'teal': True, 'both': True, 'bit': 60, 'head': 60},
    ('wood_elf', 'marksman'): {'src': 'wood_elf_marksman.jpg', 'cloth': 'loden', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'marksman_f'): {'src': 'wood_elf_marksman_f.jpg', 'cloth': 'loden', 'teal': True, 'both': True, 'bit': 60, 'head': 20},
    ('wood_elf', 'wizard_f'): {'src': 'wood_elf_wizard_f.jpg', 'tall': 250, 'cloth': 'bracken', 'hat': 'peak', 'teal': True, 'both': True, 'bit': 60, 'head': 60},
    ('wood_elf', 'bard'): {'src': 'wood_elf_bard.jpg', 'cloth': 'umber', 'hat': True, 'sat': 6, 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'bard_f'): {'src': 'wood_elf_bard_f.jpg', 'cloth': 'forest', 'hat': True, 'teal': True, 'both': True, 'bit': 60, 'head': 20},
    ('wood_elf', 'shaman'): {'src': 'wood_elf_shaman.jpg', 'cloth': 'forest', 'teal': True, 'both': True, 'bit': 60, 'head': 40},
    ('wood_elf', 'shaman_f'): {'src': 'wood_elf_shaman_f.jpg', 'cloth': 'khaki', 'teal': True, 'both': True, 'bit': 60, 'head': 50},
    ('wood_elf', 'wizard'): {'src': 'wood_elf_wizard.jpg', 'tall': 250, 'cloth': 'coat', 'hat': 'peak', 'teal': True, 'both': True, 'bit': 60, 'head': 20},
    ('wood_elf', 'cleric_f'): {'src': 'wood_elf_cleric_f.jpg', 'sat': 14, 'teal': True, 'bit': 60},
    ('wood_elf', 'druid_m'): {'src': 'wood_elf_druid_m.jpg', 'cloth': 'coat', 'teal': True, 'both': True, 'bit': 60, 'head': 60},
    ('wood_elf', 'druid'): {'src': 'wood_elf_druid.jpg', 'cloth': 'forest', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'tracker'): {'src': 'wood_elf_tracker.jpg', 'cloth': 'umber', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'tracker_f'): {'src': 'wood_elf_tracker_f.jpg', 'cloth': 'forest', 'teal': True, 'both': True, 'bit': 60, 'head': 0},
    ('wood_elf', 'cleric'): {'src': 'wood_elf_cleric.jpg', 'sat': 14, 'teal': True, 'bit': 60},
    ('human', 'squire'): {'src': 'human_squire.jpg', 'mirror': 'short'},
    ('human', 'squire_f'): {'src': 'human_squire_f.jpg', 'mirror': 'long', 'sat': 34},
    ('human', 'scout'): {'src': 'human_scout.jpg', 'mirror': 'short', 'green': True},
    ('human', 'scout_f'): {'src': 'human_scout_f.jpg', 'mirror': 'long', 'green': True},
    ('human', 'warrior'): {'src': 'human_warrior.jpg'},
    ('human', 'warrior_f'): {'src': 'human_warrior_f.jpg'},
    ('human', 'acolyte'): {'src': 'human_acolyte.jpg'},
    ('human', 'acolyte_f'): {'src': 'human_acolyte_f.jpg', 'cloth': 'habit', 'deep': True, 'both': True, 'bit': 60},
    ('human', 'sentinel'): {'src': 'human_sentinel.jpg'},
    ('human', 'sentinel_f'): {'src': 'human_sentinel_f.jpg'},
    ('human', 'cleric'): {'src': 'human_cleric.jpg', 'bit': 25},
    ('human', 'cleric_f'): {'src': 'human_cleric_f.jpg', 'cloth': 'grey'},
    ('human', 'rogue'): {'src': 'human_rogue.jpg'},
    ('human', 'rogue_f'): {'src': 'human_rogue_f.jpg', 'tall': 250, 'cloth': 'brown'},
    ('human', 'monk'): {'src': 'human_monk.jpg'},
    ('human', 'monk_f'): {'src': 'human_monk_f.jpg'},
    ('human', 'wizard'): {'src': 'human_wizard.jpg', 'tall': 250},
    ('human', 'wizard_f'): {'src': 'human_wizard_f.jpg', 'tall': 250, 'cloth': 'grey'},
    ('human', 'bard'): {'src': 'human_bard.jpg', 'tall': 247, 'bit': 60},
    ('human', 'bard_f'): {'src': 'human_bard_f.jpg', 'tall': 248, 'bit': 60, 'feather': {(2, 0): 60, (2, 1): 60, (2, 2): 60, (2, 3): 84, (3, 0): 80}},
    ('human', 'berserker'): {'src': 'human_berserker.jpg', 'cloth': 'brown'},
    ('human', 'berserker_f'): {'src': 'human_berserker_f.jpg', 'cloth': 'brown'},
    ('human', 'druid_m'): {'src': 'human_druid_m.jpg', 'green': True},
    ('human', 'druid'): {'src': 'human_druid.jpg', 'green': True, 'tall': 244, 'swap': {(1, 0): 'human_druid_windup.png'}},
    ('human', 'bulwark'): {'src': 'human_bulwark.jpg'},
    ('human', 'bulwark_f'): {'src': 'human_bulwark_f.jpg', 'cloth': 'steel'},
    ('human', 'marksman'): {'src': 'human_marksman.jpg'},
    ('human', 'marksman_f'): {'src': 'human_marksman_f.jpg'},
    ('human', 'tracker'): {'src': 'human_tracker.jpg'},
    ('human', 'tracker_f'): {'src': 'human_tracker_f.jpg', 'cloth': 'olive'},
    ('human', 'paladin'): {'src': 'human_paladin.jpg', 'steel_boots': True, 'bit': 60},
    ('human', 'paladin_f'): {'src': 'human_paladin_f.jpg', 'bit': 60},
    ('human', 'ranger'): {'src': 'human_ranger.jpg', 'cloth': 'moss', 'both': True, 'bit': 60},
    ('human', 'ranger_f'): {'src': 'human_ranger_f.jpg', 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'assassin'): {'src': 'human_assassin.jpg', 'bit': 60},
    ('human', 'assassin_f'): {'src': 'human_assassin_f.jpg', 'bit': 60},
    ('human', 'blood_knight'): {'src': 'human_blood_knight.jpg', 'bit': 60},
    ('human', 'blood_knight_f'): {'src': 'human_blood_knight_f.jpg', 'bit': 60},
    ('human', 'warlord'): {'src': 'human_warlord.jpg', 'tall': 250, 'bit': 60},
    ('human', 'warlord_f'): {'src': 'human_warlord_f.jpg', 'bit': 60},
    ('human', 'warden'): {'src': 'human_warden.jpg', 'tall': 235, 'beard': .335, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'warden_f'): {'src': 'human_warden_f.jpg', 'cloth': 'hide', 'both': True, 'bit': 60, 'swap': {(1, 3): 'human_warden_f_down.png', (3, 2): 'human_warden_f_hit.png'}},
    ('human', 'shadowknight'): {'src': 'human_shadowknight.jpg', 'tall': 244, 'sat': 20, 'bit': 60},
    ('human', 'shadowknight_f'): {'src': 'human_shadowknight_f.jpg', 'sat': 38, 'bit': 60, 'swap': {(3, 2): 'human_shadowknight_f_hit.png'}},
    ('human', 'shadowmage'): {'src': 'human_shadowmage.jpg', 'smoke': True, 'bit': 60, 'swap': {(3, 2): 'human_shadowmage_hit.png'}},
    ('human', 'shadowmage_f'): {'src': 'human_shadowmage_f.jpg', 'smoke': True, 'bit': 60},
    ('human', 'songweaver_m'): {'src': 'human_songweaver_m.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('human', 'songweaver'): {'src': 'human_songweaver.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('human', 'spellbow'): {'src': 'human_spellbow.jpg', 'glow': 'flame', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'spellbow_f'): {'src': 'human_spellbow_f.jpg', 'glow': 'flame', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'inquisitor'): {'src': 'human_inquisitor.jpg', 'tall': 246, 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'inquisitor_f'): {'src': 'human_inquisitor_f.jpg', 'tall': 246, 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'stormcaller'): {'src': 'human_stormcaller.jpg', 'glow': 'sparks', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'stormcaller_f'): {'src': 'human_stormcaller_f.jpg', 'glow': 'sparks', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8,
                                 'swap': {(1, 3): 'human_stormcaller_f_down.png', (3, 2): 'human_stormcaller_f_hit.png'}},
    ('human', 'ascetic'): {'src': 'human_ascetic.jpg', 'tall': 238, 'cloth': 'greysash'},
    ('human', 'ascetic_f'): {'src': 'human_ascetic_f.jpg', 'tall': 246, 'cloth': 'greysash'},
    ('human', 'zen_archer'): {'src': 'human_zen_archer.jpg', 'tall': 246, 'cloth': 'sash'},
    ('human', 'zen_archer_f'): {'src': 'human_zen_archer_f.jpg', 'cloth': 'sash'},
    ('human', 'necro'): {'src': 'human_necro.jpg', 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'necro_f'): {'src': 'human_necro_f.jpg', 'sat': 38, 'bit': 60},
    ('human', 'enchanter_m'): {'src': 'human_enchanter_m.jpg', 'cloth': 'loden', 'both': True, 'bit': 60},
    ('human', 'enchanter'): {'src': 'human_enchanter.jpg', 'cloth': 'loden', 'both': True, 'bit': 60},
    ('human', 'beastlord'): {'src': 'human_beastlord.jpg', 'tall': 247, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'beastlord_f'): {'src': 'human_beastlord_f.jpg', 'tall': 247, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'siegebreaker'): {'src': 'human_siegebreaker.jpg', 'bit': 60},
    ('human', 'siegebreaker_f'): {'src': 'human_siegebreaker_f.jpg', 'bit': 60},
    ('human', 'apprentice'): {'src': 'human_apprentice.jpg', 'bit': 60},
    ('human', 'apprentice_f'): {'src': 'human_apprentice_f.jpg', 'cloth': 'hoodie', 'bit': 60},
    ('human', 'archer'): {'src': 'human_archer.jpg', 'cloth': 'sage'},
    ('human', 'archer_f'): {'src': 'human_archer_f.jpg', 'cloth': 'green'},
    ('npc', 'voss'): {'src': 'npc_voss.jpg'},
    ('npc', 'harte'): {'src': 'npc_harte.jpg'},
    ('npc', 'corley'): {'src': 'npc_corley.jpg'},
    ('npc', 'corisande'): {'src': 'npc_corisande.jpg'},
    ('npc', 'osric'): {'src': 'npc_osric.jpg', 'swap': {(2, 0): 'npc_osric_20.png', (2, 1): 'npc_osric_21.png', (2, 2): 'npc_osric_22.png', (2, 3): 'npc_osric_23.png', (3, 0): 'npc_osric_30.png', (3, 1): 'npc_osric_31.png', (3, 2): 'npc_osric_32.png', (3, 3): 'npc_osric_33.png'}},
    ('npc', 'old_standard'): {'src': 'npc_old_standard.jpg'},
    ('npc', 'rook'): {'src': 'npc_rook.jpg'},
    ('npc', 'wil'): {'src': 'npc_wil.jpg'},
    ('npc', 'crane'): {'src': 'npc_crane.jpg'},
    ('npc', 'dov'): {'src': 'npc_dov.jpg'},
    ('npc', 'marsh'): {'src': 'npc_marsh.jpg', 'tall': 244},
    ('npc', 'harrow'): {'src': 'npc_harrow.jpg'},
    ('npc', 'agathe'): {'src': 'npc_agathe.jpg', 'swap': {(2, 1): 'npc_agathe_21.png', (2, 2): 'npc_agathe_22.png', (2, 3): 'npc_agathe_23.png', (3, 2): 'npc_agathe_32.png'}},
    ('npc', 'hask'): {'src': 'npc_hask.jpg'},
    ('npc', 'kit'): {'src': 'npc_kit.jpg'},
    ('npc', 'nell'): {'src': 'npc_nell.jpg'},
    ('npc', 'tobb'): {'src': 'npc_tobb.jpg'},
    ('npc', 'tobin'): {'src': 'npc_tobin.jpg'},
    ('npc', 'brielle'): {'src': 'npc_brielle.jpg'},
    ('npc', 'teodor'): {'src': 'npc_teodor.jpg'},
    ('npc', 'vell'): {'src': 'npc_vell.jpg'},
    ('npc', 'aldric'): {'src': 'npc_aldric.jpg'},
    ('npc', 'ysolde'): {'src': 'npc_ysolde.jpg'},
    ('npc', 'wen'): {'src': 'npc_wen.jpg', 'tall': 245},
    ('npc', 'aldo'): {'src': 'npc_aldo.jpg'},
    ('npc', 'ilvane'): {'src': 'npc_ilvane.jpg'},
    ('npc', 'maren'): {'src': 'npc_maren.jpg'},
    ('npc', 'thorne'): {'src': 'npc_thorne.jpg'},
    ('npc', 'aldous'): {'src': 'npc_aldous.jpg'},
    ('npc', 'aldous_possessed'): {'src': 'npc_aldous_possessed.jpg', 'tall': 245},   # with his horns: the body is as big as before
    ('human', 'shaman'): {'src': 'human_shaman.jpg', 'cloth': 'hide', 'tall': 245},
    ('human', 'shaman_f'): {'src': 'human_shaman_f.jpg', 'cloth': 'hide'},
}
# the Heralds of the Last Day (the relic chapter): one sheet each, as for named characters; sizes and weapons are KEY_RELIC in sprites.js
LOOKS.update({('npc', k): {'src': f'npc_{k}.jpg'} for k in (
    'dunmore', 'vesk', 'pell_tarrow', 'wren_holloway', 'everard', 'healed', 'healed_f', 'herald_listener', 'herald_listener_f',
    'herald_crier', 'herald_crier_f', 'herald', 'herald_f', 'hand_of_the_saint', 'hand_of_the_saint_f')})
# the Vigil, and the holders once possessed ('tall' leaves the body as big as before, under a crescent or antlers)
LOOKS.update({('npc', k): {'src': f'npc_{k}.jpg'} for k in (
    'seraphine', 'rhys', 'sabine', 'ancel', 'lambert', 'maelle', 'lamp_bearer', 'vigil_pilgrim', 'vigil_watcher', 'vigil_watcher_f', 'vigil_sentinel', 'vigil_sentinel_f',
    'vigil_sealbearer', 'vigil_sealbearer_f', 'vigil_lightbearer', 'vigil_lightbearer_f', 'seraphine_possessed', 'sabine_possessed', 'vesk_possessed')})
for k, more in {'rhys': {'steel_boots': 'dark'}, 'vigil_sentinel_f': {'steel_boots': 'dark'},                  # steel in front, brown leather behind
                'vigil_watcher_f': {'swap': {(0, 0): 'npc_vigil_watcher_f_00.png'}},                       # standing, she had the man's face and hair
                'vigil_pilgrim': {'swap': {(3, 1): 'npc_vigil_pilgrim_31.png', (3, 3): 'npc_vigil_pilgrim_33.png'}},     # his straw hat was gone
                'seraphine_possessed': {'tall': 243}, 'sabine_possessed': {'tall': 256}, 'vesk_possessed': {'tall': 245}}.items():
    LOOKS[('npc', k)].update(more)
# the named elves of the Vigil and the Heralds, and the Keepers; drawn on green
LOOKS.update({('npc', k): {'src': f'npc_{k}.jpg'} for k in ('nerise', 'caerwyn', 'ruvane', 'ossandre', 'velisse', 'teague', 'ivo', 'keeper_tender')})
# Hollowcrest (2027-01-01); 'tall' leaves the possessed Haldis's body as big as her own, under the horns
LOOKS.update({('npc', k): {'src': f'npc_{k}.jpg'} for k in ('haldis', 'haldis_possessed', 'nolan', 'urzok', 'bess', 'bess_possessed', 'tolly', 'orla')})
LOOKS[('npc', 'bess_possessed')].update(tall=236, shift={(1, 1): 24, (3, 1): -24})   # her long claw just fits
LOOKS[('npc', 'healed_f')]['shift'] = {(1, 2): 26}          # hit, her raised foot pulled her to one side
# the dwarves, all drawn in the wood elves' places, so 'head' works for them. Some sheets in src are mended (2027-01-01): the Squire man's trousers were
# dark red, the Enchanter woman's coat burgundy, the Assassin man had lost his mask (hit) and the Blood Knight man his helmet (last step).
# The Siegebreaker man's gloves came and went as he walked, so he has bare hands throughout.
LOOKS.update({('dwarf', k): {'src': f'dwarf_{k}.jpg', 'sat': 14, 'teal': True, 'bit': 60, 'head': 0, 'neck': 22} for k in (
    'squire', 'squire_f', 'scout', 'scout_f', 'acolyte', 'acolyte_f', 'apprentice', 'apprentice_f', 'warrior', 'warrior_f', 'archer', 'archer_f',
    'rogue', 'rogue_f', 'cleric', 'cleric_f', 'monk', 'monk_f', 'wizard', 'wizard_f', 'sentinel', 'sentinel_f', 'bard', 'bard_f', 'berserker',
    'berserker_f', 'druid_m', 'bulwark', 'bulwark_f', 'marksman', 'marksman_f', 'tracker', 'tracker_f', 'shaman', 'shaman_f', 'ranger', 'ranger_f',
    'enchanter_m', 'enchanter', 'shadowmage', 'shadowmage_f', 'necro', 'necro_f', 'assassin', 'assassin_f', 'shadowknight', 'shadowknight_f',
    'paladin', 'paladin_f', 'warlord', 'warlord_f', 'songweaver_m', 'songweaver', 'spellbow', 'spellbow_f', 'blood_knight', 'blood_knight_f',
    'warden', 'warden_f', 'druid', 'siegebreaker', 'siegebreaker_f', 'zen_archer', 'zen_archer_f', 'beastlord', 'beastlord_f', 'ascetic', 'ascetic_f',
    'inquisitor', 'inquisitor_f', 'stormcaller', 'stormcaller_f')})
for k, more in {'inquisitor': {'hat': True}, 'inquisitor_f': {'hat': True}, 'stormcaller': {'glow': 'sparks'}, 'stormcaller_f': {'glow': 'sparks'}, 'ascetic': {'tall': 231},
                'enchanter': {'teal': False}, 'wizard': {'tall': 250, 'hat': 'peak', 'head': 20}, 'wizard_f': {'tall': 250, 'hat': 'peak'}, 'bard': {'hat': True}, 'bard_f': {'hat': True}, 'warlord': {'tall': 250, 'hat': True, 'steel_boots': 'dark'},
                'warlord_f': {'steel_boots': 'dark'}, 'sentinel': {'steel_boots': 'dark'}, 'berserker': {'tall': 244}, 'berserker_f': {'tall': 244}, 'necro_f': {'tall': 244}, 'songweaver': {'tall': 246}}.items():
    LOOKS[('dwarf', k)].update(more)


def cut_one(rgb):
    """the one figure of a picture and where it is"""
    r, xy = figures(rgb)
    k = max(r, key=lambda i: r[i].shape[0] * r[i].shape[1])
    return r[k], xy[k]


def cut(path):
    """{(row, col): RGBA figure}"""
    out, _ = figures(np.array(Image.open(path).convert('RGB')))
    assert len(out) == 16, f'{path}: {len(out)} figures'
    return out


def smoke(path):
    """the Shadowmages' wisps, purple on the magenta background: cut again as see-through smoke at the shoulders. {(row, col): RGBA figure}"""
    a = np.array(Image.open(path).convert('RGB'))
    figs, at = figures(a)
    k = np.minimum(a[..., 0], a[..., 2]).astype(int) - a[..., 1]
    dark = ((k >= 22) & (a[..., 0] < 218)).astype(np.uint8)                  # background seen through smoke, and the thin tint round the figure
    thick = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((8, 8), np.uint8))
    wisp = (cv2.dilate(thick, np.ones((5, 5), np.uint8)) > 0) & (dark > 0)
    out = {}
    for key, f in figs.items():
        if key[1] == 3 and key[0] % 2:
            out[key] = f
            continue
        h, w = f.shape[:2]
        x, y = at[key]
        pad = 40
        g = np.zeros((h, w + 2 * pad, 4), np.uint8)
        g[:, pad:pad + w] = f
        z = np.zeros((h, w + 2 * pad), bool)
        z[int(h * .08):int(h * .36)] = wisp[y + int(h * .08):y + int(h * .36), x - pad:x + w + pad]
        r = a[y:y + h, x - pad:x + w + pad, 0].astype(np.float32)
        g[z] = np.dstack([np.full((h, w + 2 * pad), v, np.float32) for v in (66, 50, 104)] + [np.clip((240 - r) / 165, 0, .85) * 255])[z]
        cols = np.where((g[..., 3] > 0).any(0))[0]
        out[key] = g[:, cols[0]:cols[-1] + 1]
    return out


def glow(path, kind):
    """a Spellbow's flame and a Stormcaller's sparks: small bright bits beside the figure, which the plain cut drops. {(row, col): RGBA figure}"""
    a = np.array(Image.open(path).convert('RGB'))
    figs, at = figures(a)
    out = {}
    for key, f in figs.items():
        h, w = f.shape[:2]
        x, y = at[key]
        px, py = 40, 24
        x0, y0 = max(0, x - px), max(0, y - py)
        px, py = x - x0, y - y0
        big = a[y0:y + h, x0:x + w + 40]
        g = np.zeros(big.shape[:2] + (4,), np.uint8)
        g[py:py + h, px:px + w] = f
        c = big.astype(np.float32)
        lit = np.clip((c[..., 1] - 45) / 100, 0, 1)                          # the background has no green in it
        z = (g[..., 3] == 0) & (lit > .12)
        z[int(h * .5) + py:] = False
        m = np.maximum(lit, .35)[..., None]
        own = np.clip((c - (1 - m) * (255, 0, 255)) / m, 0, 255)             # its own colour, without the background's share
        if kind == 'sparks':                                                 # too thin to have kept their colour
            own[:] = (176, 228, 242)
        g[z] = np.dstack([own, lit * 255])[z]
        if kind == 'sparks':                                                 # the background's pink at their edge
            hv = cv2.cvtColor(np.ascontiguousarray(g[..., :3]), cv2.COLOR_RGB2HSV)
            pink = (hv[..., 0] > 118) & (hv[..., 0] < 170) & (hv[..., 1] > 15) & (hv[..., 2] > 120)
            pink[int(h * .5) + py:] = False
            g[pink, :3] = (176, 228, 242)
        ys, xs = np.where(g[..., 3] > 0)
        out[key] = g[ys.min():, xs.min():xs.max() + 1]
    return out


def figures(rgb):
    a = rgb.astype(np.float32)
    H, W = a.shape[:2]
    green = a[4, 4, 1] > 200 and a[4, 4, 0] < 80                          # purple clothes come on a green background
    k = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) if green else np.minimum(a[..., 0], a[..., 2]) - a[..., 1]   # how much background
    m = (k < 70).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out, at = {}, {}
    for i in range(1, n):
        x, y, w, h, area = [int(v) for v in st[i]]
        if area < W * H / 2700:
            continue
        M = (lab == i)[y:y + h, x:x + w]
        p, q = a[y:y + h, x:x + w].copy(), k[y:y + h, x:x + w]
        er = lambda s: cv2.erode(M.astype(np.uint8), np.ones((s, s), np.uint8), borderValue=0) > 0
        e = np.clip(q - 6, 0, None) * (M & ~er(3))                         # take the background's tint off the edge
        if green:
            p[..., 1] -= e
        else:
            p[..., 0] -= e
            p[..., 2] -= e
            warm = M & ~er(9) & (p[..., 0] > p[..., 1] + 25)
            p[..., 2] = np.where(warm, np.minimum(p[..., 2], p[..., 1] * .78), p[..., 2])
        key = (int((y + h / 2) // (H / 4)), int((x + w / 2) // (W / 4)))
        at[key] = (x, y)
        out[key] = np.dstack([np.clip(p, 0, 255), M * 255.]).astype(np.uint8)
    return out, at


# Gemini keeps raising the wrong fist in the front wind-up (row 2, figure 1), always in the same pose. 'mirror' turns the body around
# the neck, so the sword arm goes up, and keeps the head, which looks at the target. Points are for a 2048 px picture.
NECK = 251
SET = (6, 7)          # the head is set down this much (right, down) on the turned body
NAPE = [(236, 690), (262, 688), (276, 700), (290, 709), (304, 717), (304, 745), (290, 760), (236, 740)]
HEAD_L = [(260, 712), (252, 720), (230, 721), (210, 718), (196, 708), (180, 690), (170, 650), (175, 600), (290, 600)]
HEAD = {'long': HEAD_L + [(290, 646), (304, 662), (302, 684), (290, 699), (270, 704)],          # a bun, or hair over the ears
        'short': HEAD_L + [(290, 650), (285, 672), (279, 686), (270, 694), (262, 702)]}


def mirror_windup(path, hair):
    a = np.array(Image.open(path).convert('RGB').resize((2048, 2048), Image.LANCZOS))
    box = (0, 512, 512, 1024)
    cell = a[box[1]:box[3], box[0]:box[2]]
    sheet = np.full((2048, 2048, 3), (255, 0, 255), np.uint8)
    sheet[box[1]:box[3], box[0]:box[2]] = cell
    f, (fx, fy) = cut_one(sheet)
    full = np.zeros((512, 700, 4), np.uint8)                                # room to turn; x is shifted by 100
    full[fy - 512:fy - 512 + f.shape[0], fx + 100:fx + 100 + f.shape[1]] = f
    m = Image.new('L', (700, 512))
    ImageDraw.Draw(m).polygon([(x + 100, y - 512) for x, y in HEAD[hair]], fill=255)
    m = (np.array(m) > 0) & (full[..., 3] > 0)
    c = NECK + 100
    idx = 2 * c - np.arange(700)
    ok = (idx >= 0) & (idx < 700)
    body = np.zeros_like(full)
    body[:, ok] = full[:, idx[ok]]
    mm = np.zeros_like(m)
    mm[:, ok] = m[:, idx[ok]]
    gone = cv2.dilate(mm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    body[gone, 3] = 0
    # The far shoulder was hidden behind the chin. Rebuild it: cloth from the shoulder up to the nape, with a dark edge, and the head set down on it.
    m, head = np.roll(m, SET, (1, 0)), np.roll(full, SET, (1, 0))
    slope = Image.new('L', (700, 512))
    ImageDraw.Draw(slope).polygon([(x + 100, y - 512) for x, y in NAPE], fill=255)
    hole = (np.array(slope) > 0) & (body[..., 3] == 0)
    good = cv2.erode((body[..., 3] > 0).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0     # not from the outline
    good[:, :c - 20] = False
    d, lab = cv2.distanceTransformWithLabels((~good).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(good)
    mp = np.zeros((lab.max() + 1, 2), int)
    mp[lab[ys, xs]] = np.c_[ys, xs]
    q = mp[lab]
    seam = hole | (gone & (body[..., 3] > 0)) | (cv2.dilate(hole.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) & (body[..., 3] > 0) & ~good & (np.arange(512)[:, None] > 170)
    fillc = cv2.GaussianBlur(body[..., :3][q[..., 0], q[..., 1]], (0, 0), 2.2)
    body[seam, :3] = fillc[seam]
    body[hole, 3] = 255
    solid = body[..., 3] > 0
    edge = seam & ~(cv2.erode(solid.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0)
    body[edge, :3] = (body[edge, :3] * .38).astype(np.uint8)
    body[m] = head[m]
    n, lab, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 0).astype(np.uint8), connectivity=4)
    body[lab != 1 + st[1:, 4].argmax()] = 0
    ys, xs = np.where(body[..., 3] > 0)
    return body[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# The wood elf sheets of 2026-12-26 all stand in exactly the same places, so a head and a tunic can be named by where they are.
# Points are for a 1932 px picture.
HEADS = {(0, 0): (243, 140), (0, 1): (726, 140), (0, 2): (1210, 140), (0, 3): (1688, 146), (1, 0): (221, 643), (1, 1): (688, 657), (1, 2): (1268, 630), (1, 3): (1566, 845),
         (2, 0): (238, 1100), (2, 1): (722, 1100), (2, 2): (1205, 1100), (2, 3): (1692, 1107), (3, 0): (235, 1590), (3, 1): (752, 1604), (3, 2): (1146, 1602), (3, 3): (1557, 1832)}
STAND = [(200, 190), (275, 190), (280, 235), (272, 262), (285, 320), (235, 335), (192, 320), (203, 262), (199, 235)]
BACK = [(205, 1145), (268, 1145), (270, 1235), (285, 1290), (190, 1290), (203, 1235)]
by = lambda pts, x, y=0: [(a + x, b + y) for a, b in pts]
TUNIC = {(0, 0): STAND, (0, 1): by(STAND, 483), (0, 2): by(STAND, 967), (0, 3): by(STAND, 1445, 5),
         (1, 0): [(180, 690), (262, 690), (264, 735), (258, 765), (285, 806), (215, 828), (165, 806), (190, 765), (184, 730)],
         (1, 1): [(660, 705), (738, 692), (745, 725), (722, 735), (722, 762), (755, 765), (800, 808), (732, 828), (680, 808), (700, 770), (668, 735)],
         (1, 2): [(1195, 672), (1283, 672), (1258, 725), (1250, 750), (1264, 814), (1150, 780), (1195, 735)], (1, 3): [(1700, 815), (1762, 822), (1742, 872), (1700, 862)],
         (2, 0): BACK, (2, 1): by(BACK, 484), (2, 2): by(BACK, 966), (2, 3): by(BACK, 1453, 6),
         (3, 0): [(205, 1635), (272, 1635), (275, 1715), (305, 1772), (187, 1772), (205, 1715)], (3, 1): [(690, 1650), (765, 1655), (745, 1715), (760, 1740), (747, 1784), (645, 1764), (677, 1715)],
         (3, 2): [(1135, 1640), (1195, 1645), (1208, 1700), (1252, 1745), (1242, 1782), (1153, 1782), (1155, 1715)], (3, 3): [(1650, 1788), (1742, 1786), (1747, 1872), (1655, 1862)]}


def zones(key, at, shape, W, down, hat, neck=0):
    """where this figure's head is (hood, hat and hair; 'down': this much longer; 'neck': ends this much higher, for a dwarf's short neck), and its tunic"""
    k, (x, y) = W / 1932, at
    pic = lambda draw: (draw(m := Image.new('L', (shape[1], shape[0]))), np.array(m) > 0)[1]
    pt = lambda a, b: (a * k - x, b * k - y)
    cx, cy = HEADS[key]
    lying = key[0] % 2 and key[1] == 3
    rx, ry = (50, 60) if lying else (47, 49 if key[0] < 2 else 45)
    if neck and lying:
        cx, rx = cx - neck / 2, rx - neck / 2
    elif neck:
        cy, ry = cy - neck / 2, ry - neck / 2
    def head(m):
        d = ImageDraw.Draw(m)
        d.ellipse([pt(cx - rx, cy - ry), pt(cx + rx, cy + ry)], fill=255)
        if down and key[0] > 1:
            d.rectangle([pt(cx, cy - 30), pt(cx + rx + min(down, 20), cy + 30)] if lying else [pt(cx - 44, cy), pt(cx + 38, cy + ry - 8 + down)], fill=255)
        if hat and not lying:                                                # a wide brim, or a ponytail
            d.ellipse([pt(cx - 78, cy - 55), pt(cx + 78, cy + 12)], fill=255)
        if hat == 'peak':                                                    # a pointed hat
            d.rectangle([pt(cx - 68, cy - 80), pt(cx + 48, cy + 45)] if lying else [pt(cx - 80, cy - 90), pt(cx + 90, cy + (34 - neck if key[0] > 1 else 8))], fill=255)
    return pic(head), pic(lambda m: ImageDraw.Draw(m).polygon([pt(*q) for q in TUNIC[key]], fill=255))


def stands_at(f, lying):
    """the point of the figure that belongs on the hex centre"""
    al = f[..., 3] > 0
    H, W = al.shape
    if lying:
        return W / 2, H * .62
    band = al.copy()
    band[:int(H * .90)] = False                                            # the boots: one or two blobs
    n, _, st, _ = cv2.connectedComponentsWithStats(band.astype(np.uint8))
    b = [s for s in st[1:] if s[4] > 60]
    x = (min(s[0] for s in b) + max(s[0] + s[2] for s in b)) / 2
    y = np.mean([s[1] + s[3] for s in b]) - H * .02
    return x, y


def red_cloth(f, green, sat=24, deep=False, cloth=None, bit=250, both=False, beard=0, zone=None, teal=False):
    """the enemy's copy: grey-blue cloth turns red, or the green cloak where there is one"""
    o, a = f.copy(), f[..., 3:].astype(np.float32) / 255
    rgb = np.ascontiguousarray(f[..., :3])
    soft = (cv2.GaussianBlur(rgb * a, (0, 0), 2.5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 2.5)[..., None], .01)).clip(0, 255).astype(np.uint8)
    area = cv2.cvtColor(soft, cv2.COLOR_RGB2HSV).astype(np.float32)          # judged on a blurred copy, so cloth turns in whole areas
    px = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
    lo, hi, sat = (36, 80, 46) if green else (72 if teal else 90, 125, sat)                   # a green cloak turns instead of the tunic; steel is greyer than cloth
    w = np.clip((area[..., 1] - sat) / 8, 0, 1) * ((area[..., 0] > lo) & (area[..., 0] < hi))
    n, lab, st, _ = cv2.connectedComponentsWithStats((w > 0).astype(np.uint8))
    w[np.isin(lab, [k for k in range(1, n) if st[k, 4] < bit])] = 0          # not green eyes
    near = cv2.dilate(w, np.ones((11, 11), np.uint8))                        # its seams and edges, pixel by pixel
    w = np.maximum(w, near * ((px[..., 1] > sat - 4) & (px[..., 0] > lo - 4) & (px[..., 0] < hi + 6)))
    L = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
    if deep:                                                                 # and its greyest folds turn with the rest (most of her cross too)
        shut = cv2.morphologyEx(w.astype(np.float32), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
        w = np.maximum(w, shut * ((px[..., 1] < 60) & (px[..., 2] < 190) & (px[..., 2] > 60)))
    blue = w * ~((px[..., 0] < 22) & (px[..., 1] > 60))
    if cloth:                                                                # no blue in it: picked by its own colour, pixel by pixel
        H, S, V = px[..., 0], px[..., 1], px[..., 2]
        hh, ww = H.shape
        upper = np.arange(ww)[None] < ww * .52 if ww > 1.8 * hh else np.arange(hh)[:, None] < hh * .53
        m = {'grey': lambda: (S < 72) & (V > 52) & (V < 172),
             'steel': lambda: (S < 75) & (V > 72) & (V < 238) & ((H > 85) | (S < 30)),          # with dark hair beside it
             'brown': lambda: ((H < 27) | (H > 172)) & (S > 62) & (V > 34) & (V < 130),
             'hide': lambda: (((H < 27) | (H > 172)) & (S > 62) & (V > 34) & (V < 125)) | ((H >= 12) & (H < 24) & (S > 98) & (V > 72) & (V < 212)),   # leather and tan cloth; not skin (redder) or fur (paler)
             'leather': lambda: (((H < 27) | (H > 172)) & (S > 76) & (V > 34) & (V < 125)) | ((H >= 7) & (H < 27) & (S > 80) & (V > 72) & (V < 172)),
             'sash': lambda: (H > 84) & (H < 135) & (S > 14) & (V > 58) & (V < 200),              # grey-blue, over skin and pale cloth
             'greysash': lambda: ((S < 58) | ((H > 84) & (H < 140) & (S < 110))) & (V > 44) & (V < 172),   # the same, but plainer grey
             'coat': lambda: (S < 125) & (V > 36) & (V < 118),               # a dark brown or black coat
             'loden': lambda: (H >= 11) & (H < 40) & (S > 60) & (S < 152) & (V > 40) & (V < 150),     # olive brown; belts and boots are redder
             'green': lambda: (H > 34) & (H < 100) & (S > 38) & (V > 26),
             'sage': lambda: (H > 28) & (H < 105) & (S > 20) & (V > 26),        # a greyer green
             'habit': lambda: (S < 48) & (V > 62) & (V < 196),               # a pale grey robe under a white head cloth
             'hoodie': lambda: (((H > 84) & (H < 135)) | (S < 60)) & (V > 34) & (V < 175),
             'moss': lambda: (H >= 15) & (H < 40) & (S > 60) & (V > 45) & (V < 185),
             'forest': lambda: (H >= 15) & (H < 100) & (S > 38) & (V > 30) & (V < 185),
             'slate': lambda: ((S < 28) | ((H > 60) & (H < 140))) & (V > 40) & (V < 200) & upper,        # a grey-blue hood or sash, nearly steel
             'cloak': lambda: (H >= 18) & (H < 48) & (S > 72) & (V > 36) & (V < 185),
             'tan': lambda: (H >= 5) & (H < 32) & (S > 92) & (V > 58) & (V < 185),
             'tunic': lambda: zone[1] & ((H < 21) | (H > 172)) & (S > 84) & (V > 46) & (V < 185),    # bare arms: only the tunic
             'umber': lambda: (H >= 4) & (H < 32) & (S > 92) & (V > 46) & (V < 185) & ~((H < 15) & (V > 132)),    # a brown coat, not her hands
             'khaki': lambda: (H >= 9) & (H < 42) & (S > 52) & (S < 175) & (V > 44) & (V < 215) & ~((H < 13) & (V > 118)),
             'bracken': lambda: (S < 160) & (V > 36) & (V < 146) & ~((H < 15) & (V > 118)),       # an olive tunic and a dark cloak
             'linen': lambda: zone[1] & (H >= 8) & (H < 34) & (S > 34) & (S < 134) & (V > 66) & (V < 225),     # a pale tunic, not bare arms
             'skirt': lambda: zone[1] & (np.arange(hh)[:, None] > hh * (.6 if ww > 1.8 * hh else .5)) & (S > 48) & (V > 22) & (V < 110),   # the cloth under a breastplate
             'olive': lambda: (H >= 9) & (H < 40) & (S > 30) & (S < 97) & (V > 50) & (V < 185)}[cloth]()
        if cloth == 'habit':                                                  # the white head cloth and its folds stay white
            white = cv2.morphologyEx(((S < 70) & (V > 203) & (f[..., 3] > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            k, lab, st, ct = cv2.connectedComponentsWithStats(cv2.dilate(white, np.ones((7, 7), np.uint8)))
            top = 1 + st[1:, 4].argmax()                                     # the head, and the collar just below it
            pts = np.argwhere(np.isin(lab, [i for i in range(1, k) if st[i, 4] > 120 and np.hypot(*(ct[i] - ct[top])) < .24 * max(m.shape)]) & (white > 0))[:, ::-1]
            veil = cv2.fillConvexPoly(np.zeros(m.shape, np.uint8), cv2.convexHull(pts.astype(np.int32)), 1) > 0
            ax = 1 if m.shape[1] > 1.8 * m.shape[0] else 0                    # round the head, down to the neck, right to the edge; lying down, along
            p0, p1 = np.where(veil.any(1 - ax))[0][[0, -1]]
            head = np.arange(m.shape[ax]) < p0 + .62 * (p1 - p0)
            veil |= (cv2.dilate(veil.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0) & (head[None] if ax else head[:, None]) & (cv2.dilate(((H < 22) & (S > 75)).astype(np.uint8), np.ones((3, 3), np.uint8)) == 0)
            m &= ~veil
        if zone:
            m &= ~zone[0]
        elif cloth in ('hide', 'leather', 'coat'):                                                  # her skin is close to the tan, so the head is left out: on top, or at the left when lying
            h, wd = m.shape
            if wd > 1.8 * h:
                m[:, :int(wd * .27)] = False
            elif cloth != 'hide':                                            # only the head's own columns, so a raised sleeve turns too
                on = np.r_[False, (f[int(h * .04):int(h * .2), :, 3] > 0).any(0), False].astype(int)
                run = np.c_[np.where(np.diff(on) == 1)[0], np.where(np.diff(on) == -1)[0]]
                x0, x1 = run[(run[:, 1] - run[:, 0]).argmax()]
                m[:int(h * .27), max(0, x0 - 6):x1 + 6] = False
            else:
                m[:int(h * .27)] = False
            if beard and wd > 1.8 * h:                                       # a long beard hangs below that line
                m[:, :int(wd * .345)] = False
            elif beard:
                hd = np.where((f[int(h * .1):int(h * .2), :, 3] > 0).sum(0) > h * .03)[0]
                m[:int(h * beard), max(0, hd[0] - 4):hd[-1] + 5] = False
        m = (m & (f[..., 3] > 0)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        w = np.where(np.isin(lab, [k for k in range(1, n) if st[k, 4] >= 60]), 1., 0.).astype(np.float32)
        if both:                                                             # the blue cloth as well
            w = np.maximum(w, blue).astype(np.float32)
            if zone and cloth != 'coat':
                w[zone[0] & (px[..., 0] < 84)] = 0
        if cloth == 'habit':
            w[veil] = 0
    s = L[..., 1].copy()
    skin = (L[..., 0] < 22) & (s > 60)                                       # skin and leather stay
    w = w if cloth else np.where(skin, 0, w)
    L[..., 0], L[..., 1] = 177, np.clip(s * .9 + 78, 0, 200)
    L[..., 2] *= .95
    if cloth:
        L[..., 1], L[..., 2] = np.clip(s * .5 + 105, 0, 185), L[..., 2] * {'brown': 1.2, 'hide': .9, 'hoodie': 1, 'loden': 1.05, 'coat': 1.05, 'sash': .85, 'greysash': .85}.get(cloth, .92)
    if cloth in ('sash', 'greysash', 'slate') or cloth == 'grey' and both:                                             # a grey-blue coat, all of it
        L[..., 1] = np.clip(L[..., 1] + 45, 0, 190)
    if deep:                                                                 # pale cloth would turn pink
        L[..., 1], L[..., 2] = np.clip(L[..., 1] + 45, 0, 200), L[..., 2] * .8
    r = cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB)
    o[..., :3] = (rgb * (1 - w[..., None]) + r * w[..., None]).astype(np.uint8)
    return o


def cream(f, right):
    """the Bard woman's feather, red in some of her back poses, in the cream of the others; right: where it ends"""
    o = f.copy()
    box = np.ascontiguousarray(o[:38, :right, :3])
    h = cv2.cvtColor(box, cv2.COLOR_RGB2HSV).astype(np.float32)
    red = ((h[..., 0] < 12) | (h[..., 0] > 168)) & (h[..., 1] > 70)
    h[..., 0], h[..., 1], h[..., 2] = 13, h[..., 1] * .33, np.clip(h[..., 2] * 1.0 + 8, 0, 225)
    o[:38, :right, :3] = np.where(red[..., None], cv2.cvtColor(h.astype(np.uint8), cv2.COLOR_HSV2RGB), box)
    return o


def steel_boots(f, lying, dark=False):
    """the Paladin man's back poses had brown boots; the front ones are steel"""
    o = f.copy()
    h, wd = o.shape[:2]
    part = (slice(None), slice(int(wd * .66), None)) if lying else (slice(int(h * .69), None), slice(None))
    box = np.ascontiguousarray(o[part][..., :3])
    c = cv2.cvtColor(box, cv2.COLOR_RGB2HSV).astype(np.float32)
    brown = ((c[..., 0] < 24) | (c[..., 0] > 168)) & (c[..., 1] > 50)
    v = np.clip(c[..., 2] * 1.5 - 18, 0, 225)
    if dark:                                                               # the Vigil's duller steel; not the tabard's hem or its shade
        brown &= (c[..., 2] < 150) & (c[..., 0] < 13)
        v = np.clip(c[..., 2] * 1.12, 0, 170)
    c[..., 0], c[..., 1], c[..., 2] = (18, 22, v) if dark else (120, 14, v)
    o[part][..., :3] = np.where(brown[..., None], cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_HSV2RGB), box)
    return o


# The enemy's red is a couple of pieces of gear: what is blue from the start (undershirt, cape, scarf), and the belt; never the boots (user, 2026-12-27).
# Looks not named here have only a scarf, tabard, sash or cape of blue, and turn by their own rule.
# blue: all blue cloth but the head's; full: the same by the look's own cloth rule (cloth too grey to be found as blue); hat: a blue hat stays;
# robe: it hangs over the (brown) boots; bare: blue trousers stay; grey: and a tunic so grey that the blue rule misses half of it; scarf: only the blue at the neck; skirt: the look's own rule, below the belt; belt, wrists: the leather there; cape: it hides the belt from behind
PIECES = {(r, l): p for r, sets in {
    'human': {
        'blue': 'squire acolyte monk monk_f rogue tracker apprentice cleric marksman_f',
        'blue hat': 'bard bard_f',
        'blue hat robe': 'wizard',
        'blue bare': 'marksman necro_f',
        'full': 'cleric_f songweaver_m songweaver apprentice_f',
        'full hat robe': 'wizard_f',
        'blue belt': 'necro beastlord beastlord_f warden warden_f ranger ranger_f enchanter_m enchanter spellbow spellbow_f stormcaller stormcaller_f',
        'blue belt cape': 'scout scout_f',
        'belt wrists': 'archer archer_f rogue_f berserker berserker_f shaman shaman_f',
        'belt wrists cape': 'druid_m druid tracker_f',
        'belt': 'acolyte_f',
        'skirt belt': 'warrior warrior_f sentinel sentinel_f bulwark bulwark_f',
        'scarf belt': 'inquisitor inquisitor_f',
    },
    'wood_elf': {
        'full bare': 'songweaver_m songweaver',
        'blue': 'cleric_f cleric',
        'blue belt': 'acolyte acolyte_f rogue bard shaman shaman_f enchanter enchanter_m beastlord beastlord_f ranger_f warden warden_f spellbow spellbow_f apprentice apprentice_f archer archer_f monk_f marksman marksman_f tracker',
        'blue belt grey': 'squire',
        'blue belt cape grey': 'berserker scout_f',
        'blue belt cape': 'berserker_f ranger scout necro necro_f bard_f druid druid_m tracker_f wizard wizard_f rogue_f',
        'scarf belt': 'inquisitor inquisitor_f',
    },
    'dwarf': {
        'blue': 'squire squire_f acolyte acolyte_f cleric cleric_f monk monk_f marksman marksman_f shadowmage shadowmage_f assassin assassin_f songweaver_m songweaver bard bard_f',
        'blue robe': 'wizard wizard_f paladin paladin_f warlord warlord_f',
        'blue belt cape': 'scout scout_f archer_f necro_f',
        'blue belt': 'apprentice apprentice_f warrior warrior_f archer rogue rogue_f sentinel sentinel_f berserker druid_m druid bulwark bulwark_f shaman shaman_f '
                     'enchanter_m enchanter necro shadowknight shadowknight_f spellbow spellbow_f warden siegebreaker siegebreaker_f '
                     'zen_archer zen_archer_f beastlord ascetic ascetic_f inquisitor stormcaller stormcaller_f',
        'blue belt greyscarf': 'ranger ranger_f tracker tracker_f berserker_f warden_f blood_knight blood_knight_f beastlord_f inquisitor_f',
    },
}.items() for p, ls in sets.items() for l in ls.split()}
# Where the pieces are, in the finished 300 px cell: every sheet copies the same poses, so one map does for all.
COLLAR = {
    (0, 0): [[(121, 72), (183, 72), (193, 100), (175, 130), (127, 130), (120, 107)]],
    (0, 1): [[(125, 72), (187, 72), (197, 100), (178, 130), (130, 130), (123, 107)]],
    (0, 2): [[(119, 69), (181, 69), (191, 97), (172, 127), (124, 127), (117, 103)]],
    (0, 3): [[(123, 75), (185, 75), (195, 103), (177, 133), (129, 133), (122, 109)]],
    (1, 0): [[(113, 77), (175, 73), (188, 103), (170, 127), (127, 127), (112, 103)]],
    (1, 1): [[(90, 99), (137, 77), (170, 93), (160, 127), (120, 137), (93, 113)]],
    (1, 2): [[(179, 77), (241, 75), (255, 103), (230, 130), (180, 127), (172, 107)]],
    (1, 3): [[(85, 197), (120, 197), (130, 233), (107, 267), (73, 263)]],
    (2, 0): [[(110, 63), (183, 63), (193, 93), (150, 120), (107, 100)]],
    (2, 1): [[(113, 63), (187, 63), (197, 93), (153, 120), (110, 100)]],
    (2, 2): [[(108, 59), (181, 59), (191, 89), (148, 116), (105, 96)]],
    (2, 3): [[(113, 63), (187, 63), (197, 93), (153, 120), (110, 100)]],
    (3, 0): [[(110, 70), (175, 70), (183, 93), (147, 120), (107, 103)]],
    (3, 1): [[(140, 77), (217, 83), (207, 100), (167, 123), (133, 107)]],
    (3, 2): [[(53, 77), (123, 80), (123, 100), (87, 125), (50, 107)]],
    (3, 3): [[(70, 203), (113, 203), (120, 233), (107, 263), (70, 263)]],
}
SKIRT = {
    (0, 0): [[(115, 147), (180, 147), (183, 181), (148, 190), (109, 181)]],
    (0, 1): [[(118, 147), (183, 147), (186, 181), (151, 190), (113, 181)]],
    (0, 2): [[(112, 143), (177, 143), (180, 178), (145, 187), (107, 178)]],
    (0, 3): [[(117, 149), (182, 149), (185, 184), (150, 193), (111, 184)]],
    (1, 0): [[(119, 149), (175, 149), (190, 181), (143, 190), (103, 177)]],
    (1, 1): [[(110, 155), (167, 159), (187, 181), (153, 195), (99, 175)]],
    (1, 2): [[(152, 143), (211, 149), (213, 185), (167, 185), (128, 167)]],
    (1, 3): [[(155, 210), (197, 210), (180, 233), (167, 273), (143, 263)]],
    (2, 0): [[(119, 145), (177, 145), (187, 181), (110, 181)]],
    (2, 1): [[(122, 145), (181, 145), (190, 181), (113, 181)]],
    (2, 2): [[(117, 141), (175, 141), (185, 177), (108, 177)]],
    (2, 3): [[(122, 145), (181, 145), (190, 181), (113, 181)]],
    (3, 0): [[(124, 145), (177, 145), (200, 181), (110, 181)]],
    (3, 1): [[(127, 148), (185, 153), (192, 187), (108, 179)]],
    (3, 2): [[(83, 157), (133, 151), (157, 167), (140, 188), (83, 191)]],
    (3, 3): [[(145, 208), (183, 207), (187, 260), (145, 261)]],
}
BELT = {
    (0, 0): [[(117, 137), (180, 137), (181, 147), (117, 147)]],
    (0, 1): [[(121, 137), (183, 137), (184, 147), (121, 147)]],
    (0, 2): [[(115, 133), (177, 134), (178, 144), (115, 143)]],
    (0, 3): [[(119, 139), (182, 140), (183, 150), (119, 149)]],
    (1, 0): [[(120, 138), (175, 139), (175, 149), (120, 148)]],
    (1, 1): [[(108, 143), (157, 147), (157, 158), (108, 153)]],
    (1, 2): [[(155, 132), (212, 140), (211, 151), (153, 143)]],
    (1, 3): [[(147, 212), (157, 212), (157, 257), (147, 257)]],
    (2, 0): [[(120, 134), (177, 135), (178, 145), (120, 144)]],
    (2, 1): [[(123, 134), (181, 135), (181, 145), (123, 144)]],
    (2, 2): [[(118, 130), (175, 131), (176, 141), (118, 140)]],
    (2, 3): [[(123, 134), (181, 135), (181, 145), (123, 144)]],
    (3, 0): [[(125, 135), (178, 135), (179, 145), (125, 145)]],
    (3, 1): [[(132, 135), (185, 143), (185, 153), (131, 146)]],
    (3, 2): [[(84, 148), (132, 139), (135, 149), (84, 158)]],
    (3, 3): [[(137, 213), (147, 213), (147, 259), (137, 259)]],
}
WRISTS = {
    (0, 0): [[(100, 130), (115, 133), (113, 155), (99, 153)], [(179, 132), (201, 132), (201, 157), (180, 156)]],
    (0, 1): [[(99, 148), (115, 125), (128, 133), (108, 155)], [(190, 133), (212, 133), (212, 157), (192, 156)]],
    (0, 2): [[(97, 131), (115, 133), (112, 153), (96, 152)], [(179, 131), (200, 131), (200, 155), (180, 153)]],
    (0, 3): [[(89, 128), (108, 121), (112, 139), (92, 145)], [(193, 132), (212, 127), (220, 147), (201, 151)]],
    (1, 0): [[(92, 31), (120, 33), (107, 63), (81, 60)], [(197, 127), (217, 120), (224, 143), (204, 148)]],
    (1, 1): [[(36, 95), (63, 92), (63, 112), (37, 113)], [(153, 124), (181, 119), (183, 137), (156, 145)]],
    (1, 2): [[(127, 85), (143, 79), (157, 99), (140, 105)], [(227, 127), (255, 127), (255, 148), (225, 145)]],
    (1, 3): [[(28, 253), (53, 259), (55, 275), (29, 267)], [(121, 257), (140, 237), (153, 250), (130, 275)]],
    (2, 0): [[(99, 132), (119, 135), (117, 153), (100, 152)], [(175, 137), (196, 132), (203, 155), (184, 160)]],
    (2, 1): [[(95, 132), (113, 135), (112, 152), (95, 151)], [(185, 141), (201, 132), (213, 151), (200, 159)]],
    (2, 2): [[(99, 130), (119, 132), (117, 148), (100, 147)], [(179, 135), (197, 128), (205, 149), (188, 156)]],
    (2, 3): [[(89, 123), (109, 128), (105, 144), (88, 141)], [(200, 119), (217, 119), (217, 136), (200, 137)]],
    (3, 0): [[(197, 32), (212, 33), (219, 60), (201, 63)], [(80, 125), (99, 130), (95, 148), (76, 143)]],
    (3, 1): [[(237, 127), (248, 120), (264, 137), (256, 151)]],
    (3, 2): [[(152, 85), (167, 89), (160, 110), (143, 107)], [(44, 127), (63, 127), (67, 150), (47, 150)]],
    (3, 3): [[(132, 261), (156, 263), (156, 280), (132, 280)]],
}
BOOTS = {
    (0, 0): [[(105, 205), (150, 205), (150, 253), (105, 253)], [(159, 208), (195, 208), (195, 263), (159, 263)]],
    (0, 1): [[(105, 240), (127, 209), (148, 209), (145, 261), (105, 261)], [(161, 205), (181, 197), (197, 230), (195, 255), (163, 255), (169, 230)]],
    (0, 2): [[(124, 210), (167, 210), (176, 230), (176, 257), (124, 257)]],
    (0, 3): [[(100, 205), (141, 205), (137, 253), (100, 253)], [(161, 212), (188, 203), (199, 233), (199, 263), (172, 263)]],
    (1, 0): [[(83, 207), (123, 207), (123, 255), (83, 255)], [(173, 212), (199, 200), (217, 243), (217, 261), (193, 261)]],
    (1, 1): [[(71, 208), (112, 208), (108, 256), (71, 256)], [(179, 208), (200, 195), (229, 233), (229, 259), (203, 259)]],
    (1, 2): [[(84, 220), (108, 195), (131, 208), (115, 248), (84, 233)], [(167, 215), (200, 211), (199, 267), (167, 267)]],
    (1, 3): [[(201, 219), (275, 233), (275, 275), (201, 275)]],
    (2, 0): [[(105, 208), (137, 208), (137, 253), (105, 253)], [(151, 209), (180, 209), (196, 240), (196, 263), (155, 263)]],
    (2, 1): [[(103, 243), (121, 208), (143, 217), (140, 264), (103, 264)], [(160, 209), (180, 200), (201, 223), (201, 241), (171, 247)]],
    (2, 2): [[(117, 204), (141, 200), (144, 209), (172, 209), (179, 260), (137, 260), (117, 233)]],
    (2, 3): [[(99, 241), (116, 205), (139, 216), (132, 260), (99, 260)], [(164, 208), (192, 205), (201, 260), (167, 260)]],
    (3, 0): [[(81, 243), (95, 203), (121, 208), (107, 257), (81, 257)], [(176, 205), (208, 204), (219, 260), (176, 260)]],
    (3, 1): [[(71, 230), (96, 200), (120, 209), (104, 259), (71, 247)], [(188, 205), (219, 204), (229, 257), (188, 257)]],
    (3, 2): [[(96, 208), (128, 208), (128, 261), (96, 261)], [(161, 216), (181, 203), (208, 225), (208, 256), (173, 256)]],
    (3, 3): [[(205, 212), (273, 233), (273, 275), (205, 275)]],
}
HAT = {      # and the head under it
    (0, 0): [(89, -24), (213, -24), (213, 53), (179, 81), (123, 81), (89, 53)],
    (0, 1): [(93, -25), (217, -25), (217, 52), (183, 80), (127, 80), (93, 52)],
    (0, 2): [(86, -27), (210, -27), (210, 50), (176, 78), (120, 78), (86, 50)],
    (0, 3): [(86, -21), (210, -21), (210, 56), (176, 84), (120, 84), (86, 56)],
    (1, 0): [(82, -14), (206, -14), (206, 63), (172, 91), (116, 91), (82, 63)],
    (1, 1): [(44, -4), (168, -4), (168, 73), (134, 101), (78, 101), (44, 73)],
    (1, 2): [(154, -17), (278, -17), (278, 60), (244, 88), (188, 88), (154, 60)],
    (1, 3): [(-7, 171), (93, 171), (99, 271), (-7, 271)],
    (2, 0): [(87, -30), (211, -30), (211, 61), (177, 75), (121, 75), (87, 61)],
    (2, 1): [(91, -29), (215, -29), (215, 62), (181, 76), (125, 76), (91, 62)],
    (2, 2): [(89, -35), (213, -35), (213, 56), (179, 70), (123, 70), (89, 56)],
    (2, 3): [(94, -28), (218, -28), (218, 63), (184, 77), (128, 77), (94, 63)],
    (3, 0): [(83, -27), (207, -27), (207, 50), (173, 78), (117, 78), (83, 50)],
    (3, 1): [(126, -15), (250, -15), (250, 62), (216, 90), (160, 90), (126, 62)],
    (3, 2): [(18, -13), (142, -13), (142, 64), (108, 92), (52, 92), (18, 64)],
    (3, 3): [(-18, 180), (82, 180), (88, 280), (-18, 280)],
}


def pieces(f, full, parts, key, s, ax, ay, zone, d):
    """the enemy's copy of one figure: only these pieces turn red; full: the copy with all its cloth turned"""
    def area(polys):
        m = np.zeros(f.shape[:2], np.uint8)
        for q in polys:
            cv2.fillPoly(m, [np.array([((x - ANCHOR[0]) / s + ax, (y - ANCHOR[1]) / s + ay) for x, y in q]).round().astype(np.int32)], 255)
        return m > 0
    o = f.copy()
    hsv = cv2.cvtColor(np.ascontiguousarray(f[..., :3]), cv2.COLOR_RGB2HSV).astype(np.float32)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    if 'blue' in parts or 'full' in parts:
        m = ~area([] if 'robe' in parts else BOOTS[key])
        if 'robe' in parts:                                                      # long white hair and beard, near the head
            x, y = np.mean(HAT[key], 0)
            m &= ~(area([[(x - 50, y - 40), (x + 50, y - 40), (x + 50, y + 82), (x - 50, y + 82)]]) & (cv2.medianBlur(V.astype(np.uint8), 7) > (172 if 'full' in parts else 150)))
            if key[0] > 1:                                                       # and its shadow under the brim
                m &= ~(area([[(x - 36, y - 10), (x + 36, y - 10), (x + 34, y + 68), (x - 34, y + 68)]]) & (cv2.GaussianBlur(V, (0, 0), 4) > 128) & ((cv2.GaussianBlur(S, (0, 0), 4) < 60) if d.get('neck') else True))
        if zone:
            m &= ~zone[0]
        elif 'hat' in parts:
            m &= ~area([HAT[key]])
        if 'bare' in parts:                                                      # between the hem and the boots
            legs = cv2.convexHull(np.concatenate([np.array(q) for q in SKIRT[key] + BOOTS[key]]).astype(np.int32))[:, 0]
            m &= ~(area([legs]) & ~(cv2.dilate(area([[(x - 10, y) if key in ((1, 3), (3, 3)) else (x, y - (10 if zone else 0)) for x, y in q] for q in SKIRT[key]]).astype(np.uint8), np.ones((3 if zone else 13, 15), np.uint8)) > 0))
        g = full if 'full' in parts else red_cloth(f, False, 10 if 'cape' in parts and not zone else d.get('sat', 14 if zone else 24), bit=60, teal=d.get('teal') or 'cape' in parts)
        o[m] = g[m]
        m &= (np.abs(g[..., :3].astype(int) - f[..., :3]).sum(-1) > 12) & (V > 40)
        if m.any():                                                              # grey-blue cloth would turn brown: make it plainly red
            red = cv2.cvtColor(np.ascontiguousarray(o[..., :3]), cv2.COLOR_RGB2HSV)
            up = m & ((red[..., 0] > 165) | (red[..., 0] < 8)) & (red[..., 1] > 24)
            red[..., 1] = np.where(up, np.maximum(red[..., 1], 138), red[..., 1])
            o[up, :3] = cv2.cvtColor(red, cv2.COLOR_HSV2RGB)[up]
    if 'greyscarf' in parts:                                                     # the same, too grey for the blue rule
        m = area([[(x, y + (45 if y > 110 and key[0] < 2 else 0)) for x, y in q] for q in COLLAR[key]] if key not in ((1, 3), (3, 3)) else COLLAR[key]) & ~zone[0]
        m &= ((S < 62) & (V > 45) & (V < 175) | (H > 72) & (H < 130) & (S > 20)) & ~((H < 20) & (S > 38)) & (f[..., 3] > 0)
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
        red = np.dstack([np.full_like(H, 177), np.clip(S * .4 + 118, 0, 190), V])
        o[m, :3] = cv2.cvtColor(red.astype(np.uint8), cv2.COLOR_HSV2RGB)[m]
    if 'scarf' in parts:
        m = area(COLLAR[key])
        if zone:
            m &= ~zone[0]
        o[m] = red_cloth(f, False, 12, bit=60, teal=True)[m]
    if 'skirt' in parts:
        m = area(SKIRT[key]); o[m] = full[m]
    hidden = 'cape' in parts and key[0] > 1
    leather = ((H < 20) | (H > 165)) & (S > 50) | (V < 60) | (d.get('cloth') == 'coat')         # not the cloth beside it (a black coat has black leather)
    strap = area((BELT[key] if 'belt' in parts and not hidden else []) + ([w for w in WRISTS[key] if not hidden or w is not min(WRISTS[key], key=lambda q: q[0][0])] if 'wrists' in parts else [])) & leather
    if 'grey' in parts:
        strap |= area(SKIRT[key]) & ((S < 38) | ((H > 60) & (H < 140))) & (V > 44) & (V < 125) & ~zone[0]
        if 'cape' in parts and key[0] < 2:                                       # and the shirt under the open cape
            strap |= zone[1] & ((S < 38) | ((H > 60) & (H < 140))) & (V > 44) & (V < 125) & ~zone[0]
    if strap.any():
        strap &= ~((H < 21) & (S > 60) & (V > 128)) & ~((S < 70) & (V > 125)) & (f[..., 3] > 0)   # not skin, not the buckle or fur
        red = hsv.copy()
        red[..., 0], red[..., 1], red[..., 2] = 177, np.clip(S * .4 + 115, 0, 190), np.clip(V * 1.25 + 14, 0, 190) * (V > 26) + V * (V <= 26)
        o[strap, :3] = cv2.cvtColor(red.astype(np.uint8), cv2.COLOR_HSV2RGB)[strap]
    return o


def build(race, look, d):
    src = os.path.join(HERE, 'src', d['src'])
    pic = np.array(Image.open(src).convert('RGB'))
    at = figures(pic)[1] if 'head' in d else None
    figs = smoke(src) if d.get('smoke') else glow(src, d['glow']) if d.get('glow') else cut(src)
    for k, p in d.get('swap', {}).items():
        figs[k] = np.array(Image.open(os.path.join(HERE, 'src', p)).convert('RGBA'))
    if d.get('mirror'):
        figs[(1, 0)] = mirror_windup(os.path.join(HERE, 'src', d['src']), d['mirror'])
    for k, x in d.get('feather', {}).items():
        figs[k] = cream(figs[k], x)
    if d.get('steel_boots'):
        for k in figs:
            if k[0] > 1:
                figs[k] = steel_boots(figs[k], k == (3, 3), d['steel_boots'] == 'dark')
    s = d.get('tall', TALL) / figs[(0, 0)].shape[0]                          # 'tall': with a hat or hood, so the body stays as big as the others'
    sheets = {t: Image.new('RGBA', (CELL * 4, CELL * 4)) for t in (('npc',) if race == 'npc' else ('ally', 'enemy'))}   # a named character has one sheet for both sides
    for (r, c), f in figs.items():
        ax, ay = stands_at(f, c == 3 and r % 2)
        ax -= d.get('shift', {}).get((r, c), 0) / s                              # moved right by this much in the cell
        zone = zones((r, c), at[(r, c)], f.shape, pic.shape[1], d['head'], d.get('hat') or look in ('inquisitor', 'inquisitor_f', 'ranger_f') and race != 'dwarf', d.get('neck', 0)) if at else None
        for t, sh in sheets.items():
            g = red_cloth(f, d.get('green'), d.get('sat', 24), d.get('deep'), d.get('cloth'), d.get('bit', 250), d.get('both'), d.get('beard', 0), zone, d.get('teal')) if t == 'enemy' else f
            if t == 'enemy' and (race, look) in PIECES:
                g = pieces(f, g, PIECES[(race, look)].split(), (r, c), s, ax, ay, zones((r, c), at[(r, c)], f.shape, pic.shape[1], 0, d.get('hat'), d.get('neck', 0)) if zone else None, d)
            if t == 'enemy' and d.get('glow'):                               # flames and sparks stay blue
                h = cv2.cvtColor(np.ascontiguousarray(f[..., :3]), cv2.COLOR_RGB2HSV)
                keep = (h[..., 2] > 165) & (h[..., 0] > 82) & (h[..., 0] < 125)
                if d.get('neck') and d['glow'] == 'sparks':                    # with their light on the cloth, which would turn pink
                    keep |= (cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & (h[..., 2] > 125) & (h[..., 0] > 82) & (h[..., 0] < 125)
                g[keep] = f[keep]
            im = Image.fromarray(g).convert('RGBa').resize((round(g.shape[1] * s), round(g.shape[0] * s)), Image.LANCZOS).convert('RGBA')
            x, y = round(ANCHOR[0] - ax * s), round(ANCHOR[1] - ay * s)
            assert x >= 1 and y >= 1 and x + im.width < CELL and y + im.height < CELL, (look, r, c, x, y, im.size)
            sh.paste(im, (c * CELL + x, r * CELL + y))
    for t, sh in sheets.items():
        p = os.path.join(OUT, race, look + '.png') if race == 'npc' else os.path.join(OUT, race, t, look + '.png')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        sh.quantize(256, method=Image.FASTOCTREE, dither=0).save(p, optimize=True)
        print(os.path.relpath(p), os.path.getsize(p) // 1024, 'KB')


# Weapon pictures, cut from two 3x3 sheets (src/weapons_1.jpg, weapons_2.jpg): name -> (length, on the 300 px pose cell; where the
# fist holds it, as a share of the length; the handle's line, as a share of the height). A bow's length is its height.
WEAPONS = [[('sword', 128, .13, .5), ('dagger', 80, .2, .5), ('axe', 96, .22, .27), ('mace', 108, .17, .5), ('katana', 132, .13, .42),
            ('greatsword', 168, .13, .5), ('maul', 156, .2, .515), ('spear', 190, .42, .5), ('halberd', 195, .4, .47)],
           [('javelin', 150, .45, .33), ('claws', 74, .52, .5), ('bow', 150, .86, .5), ('crossbow', 128, .4, .47), ('handxbow', 88, .17, .77),
            ('staff', 185, .4, .5), ('wand', 84, .18, .5), ('lute', 124, .2, .5), ('rapier', 132, .13, .5)]]


def weapons():
    """game/sprites/key/weapon/<name>.png: points right; the hold is KEY_HOLD px in (written to sprites.js by hand), halfway down"""
    hold = {}
    for n, sheet in enumerate(WEAPONS, 1):
        a = np.asarray(Image.open(os.path.join(HERE, 'src', 'weapons_%d.jpg' % n)).convert('RGB')).astype(float)
        pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
        al = np.clip(1 - (pink - 50) / 130, 0, 1)
        al[al < .15] = 0
        c = np.clip(a - (1 - al[..., None]) * np.array([255, 0, 255]), 0, 255)
        lim = c[..., 1] + 14 * al
        over = np.minimum(c[..., 0], c[..., 2]) > lim
        for ch in (0, 2):
            c[..., ch] = np.where(over, np.minimum(c[..., ch], lim), c[..., ch])
        S = a.shape[0] / 3
        for i, (name, size, gx, gy) in enumerate(sheet):
            y, x = int(i // 3 * S), int(i % 3 * S)
            q, m = c[y:y + int(S), x:x + int(S)], al[y:y + int(S), x:x + int(S)]
            ys, xs = np.flatnonzero((m > .4).any(1)), np.flatnonzero((m > .4).any(0))
            q, m = q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], m[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
            H, W = m.shape
            k = size / (H if name == 'bow' else W)
            w, h = round(W * k), round(H * k)
            ch = [np.asarray(Image.fromarray(v.astype(np.float32)).resize((w, h), Image.BOX)) for v in (q[..., 0], q[..., 1], q[..., 2], m)]
            out = np.dstack([np.clip(v / np.maximum(ch[3], .01), 0, 255) for v in ch[:3]] + [ch[3] * 255]).astype(np.uint8)
            mid = round(h * gy)
            half = max(mid, h - mid)
            im = Image.new('RGBA', (w, 2 * half))
            im.paste(Image.fromarray(out), (0, half - mid))
            p = os.path.join(OUT, 'weapon', name + '.png')
            os.makedirs(os.path.dirname(p), exist_ok=True)
            im.save(p)
            hold[name] = round(w * gx)
    print('KEY_HOLD', hold)


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]                                                      # races or race/look: dwarf wood_elf/squire; none: everything
    if not only:
        weapons()
    for (race, look), d in LOOKS.items():
        if not only or race in only or race + '/' + look in only:
            build(race, look, d)
