import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTSWANA_SKIN_PALETTES,
  resolveAvatarMoodFromContext,
  resolveAvatarRoleFromKind,
  resolveAvatarSizePx,
  resolveAvatarTraits,
} from './avatarTraits';

test('resolveAvatarTraits is strictly deterministic for the same seed across contexts', () => {
  const dirTraits = resolveAvatarTraits({
    seed: 'npc_kgosi_42',
    gender: 'female',
    age: 34,
    role: 'citizen',
  });
  const contactTraits = resolveAvatarTraits({
    seed: 'npc_kgosi_42',
    gender: 'female',
    age: 34,
    role: 'ally',
    mood: 'happy',
  });

  assert.equal(dirTraits.skin.id, contactTraits.skin.id);
  assert.equal(dirTraits.hairStyle, contactTraits.hairStyle);
  assert.equal(dirTraits.irisColor, contactTraits.irisColor);
  assert.equal(dirTraits.faceShape, contactTraits.faceShape);
  assert.equal(dirTraits.facialHair, 'none');
  assert.equal(contactTraits.facialHair, 'none');
});

test('resolveAvatarTraits produces diverse Botswana-authentic skin tones and hair styles', () => {
  const skinIds = new Set<string>();
  const hairStyles = new Set<string>();

  for (let i = 0; i < 30; i++) {
    const t = resolveAvatarTraits({
      seed: `citizen_bw_${i}_${i * 17}`,
      gender: i % 2 === 0 ? 'male' : 'female',
      age: 22 + (i % 45),
    });
    skinIds.add(t.skin.id);
    hairStyles.add(t.hairStyle);
    if (t.gender === 'female') {
      assert.equal(t.facialHair, 'none');
    }
  }

  assert.ok(skinIds.size >= Math.min(5, BOTSWANA_SKIN_PALETTES.length));
  assert.ok(hairStyles.size >= 6);
});

test('elderly characters receive silver/salt-and-pepper hair palette', () => {
  const young = resolveAvatarTraits({ seed: 'elder_check_1', gender: 'male', age: 28 });
  const elder = resolveAvatarTraits({ seed: 'elder_check_1', gender: 'male', age: 64 });

  assert.equal(young.hairPalette.base, '#171717');
  assert.equal(elder.hairPalette.highlight, '#CBD5E1');
});

test('role and force uniform traits map headgear, attire, and badges accurately', () => {
  const police = resolveAvatarTraits({
    seed: 'officer_lesego',
    forceBranch: 'police',
    forceRankIndex: 6,
  });
  assert.equal(police.role, 'police');
  assert.equal(police.showHeadgear, 'police_cap');

  const milStandard = resolveAvatarTraits({
    seed: 'major_kaboy',
    forceBranch: 'military',
    forceRankIndex: 11,
    earnedBadges: ['pilot_wings'],
  });
  assert.equal(milStandard.role, 'military');
  assert.equal(milStandard.showHeadgear, 'military_beret');

  const milCommando = resolveAvatarTraits({
    seed: 'major_kaboy',
    forceBranch: 'military',
    forceRankIndex: 11,
    earnedBadges: ['commando_beret', 'pilot_wings'],
  });
  assert.equal(milCommando.showHeadgear, 'commando_beret');

  const judge = resolveAvatarTraits({ role: 'judge' });
  assert.equal(judge.showHeadgear, 'judge_wig');
  assert.equal(judge.eyewear, 'gold_rim');

  const sheriff = resolveAvatarTraits({ role: 'sheriff' });
  assert.equal(sheriff.showHeadgear, 'sheriff_cap');
  assert.equal(sheriff.eyewear, 'shades');

  const worker = resolveAvatarTraits({ role: 'worker' });
  assert.equal(worker.showHeadgear, 'hard_hat');

  const president = resolveAvatarTraits({ seed: 'pres_thabo', office: 6 });
  assert.equal(president.role, 'president');
  assert.equal(president.suitColor, '#14532D');
  assert.equal(president.tieColor, '#FACC15');
});

test('wealth tiers differentiate ally attire and ring colors', () => {
  const modest = resolveAvatarTraits({ seed: 'ally_1', role: 'ally', wealthTier: 'Modest' });
  const tycoon = resolveAvatarTraits({ seed: 'ally_1', role: 'ally', wealthTier: 'Tycoon' });

  assert.notEqual(modest.suitColor, tycoon.suitColor);
  assert.equal(tycoon.ringColor, '#FACC15');
});

test('contextual mood, role mapping, and responsive size presets work cleanly', () => {
  assert.equal(resolveAvatarMoodFromContext({ hasGrudge: true }), 'angry');
  assert.equal(resolveAvatarMoodFromContext({ isPlotting: true }), 'smug');
  assert.equal(resolveAvatarMoodFromContext({ hasDefaulted: true }), 'worried');
  assert.equal(resolveAvatarMoodFromContext({ trust: 85 }), 'happy');
  assert.equal(resolveAvatarMoodFromContext({ trust: 15 }), 'stern');
  assert.equal(resolveAvatarMoodFromContext({ trust: 50 }), 'neutral');

  assert.equal(resolveAvatarRoleFromKind('judge'), 'judge');
  assert.equal(resolveAvatarRoleFromKind('sheriff'), 'sheriff');
  assert.equal(resolveAvatarRoleFromKind('bank'), 'bank');
  assert.equal(resolveAvatarRoleFromKind('police'), 'police');

  assert.equal(resolveAvatarSizePx('sm'), 32);
  assert.equal(resolveAvatarSizePx('md'), 44);
  assert.equal(resolveAvatarSizePx('lg'), 64);
  assert.equal(resolveAvatarSizePx('xl'), 92);
  assert.equal(resolveAvatarSizePx(88), 88);
});
