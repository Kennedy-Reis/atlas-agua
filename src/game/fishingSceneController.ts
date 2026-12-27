import * as THREE from 'three';
import { amazonAudio } from '../audio/amazonAudio';
import { MUNICIPALITIES } from '../data/worldData';
import type { GearState, LiveFishingTelemetry, TradeItemId } from '../types/game';
import { rollFishCatch, type TradeItemMeta } from './economyLogic';
import {
  createInitialFightState,
  getFishVisualSpec,
  stepFishingFight,
  type FishingEscapeReason,
  type FishingFightState,
  type FishingScenePhase,
} from './fishingFightLogic';
import { buildFishingSceneRig, type FishingSceneRig } from './fishingSceneAssets';
import { getIslandHeightAt, type DenisRig } from './proceduralAssets';
import type { FishingSpotHandle } from './tradeWorldAssets';

const _tipWorld = new THREE.Vector3();
const _targetWorld = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _prevFishPos = new THREE.Vector3();

function findBestWaterCastVector(
  fx: number,
  fz: number,
  municipality: keyof typeof MUNICIPALITIES,
): { dirX: number; dirZ: number; shoreDist: number } {
  // Probe 16 compass rays to find the direction that hits open water soonest
  let bestScore = Infinity;
  let bestDx = 0;
  let bestDz = 1;
  let bestShore = 4.2;

  const islandCenter = MUNICIPALITIES[municipality].islandCenter;
  const outX = fx - islandCenter[0];
  const outZ = fz - islandCenter[1];
  const outLen = Math.max(0.01, Math.hypot(outX, outZ));
  const prefX = outX / outLen;
  const prefZ = outZ / outLen;

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const dx = Math.sin(ang);
    const dz = Math.cos(ang);

    let shoreHit = 26;
    for (let d = 1.5; d <= 22; d += 1.0) {
      const h = getIslandHeightAt(fx + dx * d, fz + dz * d).height;
      if (h <= 0.16) {
        shoreHit = d;
        break;
      }
    }
    // Slight preference for facing outward from island center
    const alignDot = dx * prefX + dz * prefZ;
    const score = shoreHit - alignDot * 1.4;
    if (score < bestScore) {
      bestScore = score;
      bestDx = dx;
      bestDz = dz;
      bestShore = Math.min(shoreHit, 7.5);
    }
  }

  return {
    dirX: bestDx,
    dirZ: bestDz,
    shoreDist: Math.max(2.4, bestShore),
  };
}

export class FishingSceneController {
  private scene: THREE.Scene;
  private rig: FishingSceneRig;

  public active = false;
  public spot: FishingSpotHandle | null = null;
  public phase: FishingScenePhase = 'ready';

  private deckPos = new THREE.Vector3();
  private castDirX = 0;
  private castDirZ = 1;
  private castYaw = 0;
  private shoreDist = 4.5;

  private phaseTimer = 0;
  private waitDurationSec = 2.0;
  private bobberLanding = new THREE.Vector3();
  private bobberPos = new THREE.Vector3();

  private hookedFish: TradeItemMeta | null = null;
  private fight: FishingFightState | null = null;
  private isReeling = false;
  private usedBait = false;
  private caughtQty = 1;
  private escapeReason: FishingEscapeReason = null;

  private reelAudioTimer = 0;
  private creakAudioTimer = 0;
  private rippleTimer = 0;
  private prevLateral = 0;
  private prevDistance = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.rig = buildFishingSceneRig(scene);
  }

  public start(spot: FishingSpotHandle, denis: DenisRig, gear: GearState): void {
    this.active = true;
    this.spot = spot;
    this.phase = 'ready';
    this.phaseTimer = 0;
    this.hookedFish = null;
    this.fight = null;
    this.isReeling = false;
    this.escapeReason = null;
    this.caughtQty = 1;

    // Position Denis solidly on the wooden fishing deck facing open water
    const waterVec = findBestWaterCastVector(spot.pos.x, spot.pos.z, spot.spec.municipality);
    this.castDirX = waterVec.dirX;
    this.castDirZ = waterVec.dirZ;
    this.castYaw = Math.atan2(this.castDirX, this.castDirZ);
    this.shoreDist = waterVec.shoreDist;

    this.deckPos.set(spot.pos.x, spot.pos.y + 0.21, spot.pos.z);
    denis.group.position.copy(this.deckPos);
    denis.group.rotation.set(0, this.castYaw, 0);
    denis.leftLeg.rotation.set(0, 0, 0);
    denis.rightLeg.rotation.set(0, 0, 0);

    // Hide static prop rod & idle ring/prop fish on deck while Denis fishes live
    spot.propRod.visible = false;
    spot.rippleRing.visible = false;
    spot.jumpingFish.visible = false;

    this.rig.hideAll();
    this.rig.rod.setRodLevelVisual(gear.rodLevel);
    denis.rightHandAnchor.add(this.rig.rod.root);
    this.rig.rod.root.position.set(0, 0, 0);
    this.rig.rod.root.rotation.set(0.52, 0, 0);
    this.rig.rod.root.visible = true;
    this.rig.rod.setBend(0.06, 0);
  }

  public cast(useBait: boolean, gear: GearState): void {
    if (!this.active || !this.spot) return;
    if (this.phase !== 'ready' && this.phase !== 'escaped' && this.phase !== 'caught') return;

    // Return any trophy fish model back to scene & hidden
    this.rig.hideAll();
    this.rig.rod.setRodLevelVisual(gear.rodLevel);
    this.rig.rod.root.rotation.set(0.52, 0, 0);
    this.rig.rod.root.visible = true;

    this.usedBait = useBait;
    this.phase = 'casting';
    this.phaseTimer = 0;
    this.hookedFish = null;
    this.fight = null;
    this.isReeling = false;
    this.escapeReason = null;
    this.caughtQty = 1;

    const castDist = this.shoreDist + 5.8 + Math.random() * 2.4;
    const lx = this.deckPos.x + this.castDirX * castDist;
    const lz = this.deckPos.z + this.castDirZ * castDist;
    const surfaceY = Math.max(0.06, getIslandHeightAt(lx, lz).height + 0.05);
    this.bobberLanding.set(lx, surfaceY, lz);
    this.bobberPos.copy(this.deckPos).add(new THREE.Vector3(0, 1.8, 0));

    this.waitDurationSec = useBait ? 1.25 + Math.random() * 0.85 : 1.7 + Math.random() * 1.15;
    amazonAudio.playFishCast();
  }

  public setReeling(reeling: boolean): void {
    this.isReeling = reeling;
  }

  public retry(denis: DenisRig, gear: GearState): void {
    if (!this.active || !this.spot) return;
    this.rig.hideAll();
    this.rig.rod.setRodLevelVisual(gear.rodLevel);
    denis.rightHandAnchor.add(this.rig.rod.root);
    this.rig.rod.root.position.set(0, 0, 0);
    this.rig.rod.root.rotation.set(0.52, 0, 0);
    this.rig.rod.root.visible = true;
    this.rig.rod.setBend(0.06, 0);

    this.phase = 'ready';
    this.phaseTimer = 0;
    this.hookedFish = null;
    this.fight = null;
    this.isReeling = false;
    this.escapeReason = null;
    this.caughtQty = 1;
  }

  public stop(denis: DenisRig): void {
    if (!this.active) return;
    this.active = false;
    this.phase = 'ready';
    this.hookedFish = null;
    this.fight = null;
    this.isReeling = false;

    this.rig.hideAll();
    if (this.rig.rod.root.parent) {
      this.rig.rod.root.parent.remove(this.rig.rod.root);
    }
    if (this.spot) {
      this.spot.propRod.visible = true;
      this.spot.rippleRing.visible = true;
      this.spot.jumpingFish.visible = true;
    }
    this.spot = null;

    // Reset Denis upper body & arms cleanly
    denis.upperBody.rotation.set(0, 0, 0);
    denis.leftArm.rotation.set(0, 0, 0);
    denis.rightArm.rotation.set(0, 0, 0);
    denis.leftLeg.rotation.set(0, 0, 0);
    denis.rightLeg.rotation.set(0, 0, 0);
  }

  public update(
    dt: number,
    elapsed: number,
    denis: DenisRig,
    gear: GearState,
    camera: THREE.PerspectiveCamera,
    camPos: THREE.Vector3,
    camLook: THREE.Vector3,
    addTrauma: (amount: number) => void,
  ): void {
    this.rig.updateEffects(dt);
    if (!this.active || !this.spot) return;

    this.phaseTimer += dt;
    this.rig.rod.setRodLevelVisual(gear.rodLevel);

    // Keep Denis anchored firmly on the wooden fishing deck
    denis.group.position.copy(this.deckPos);
    denis.group.rotation.set(0, this.castYaw, 0);

    const perpX = -this.castDirZ;
    const perpZ = this.castDirX;

    // ── PHASE 1: READY ON DECK ──
    if (this.phase === 'ready') {
      denis.upperBody.rotation.set(Math.sin(elapsed * 2.0) * 0.025, 0, 0);
      denis.rightArm.rotation.set(-1.12 + Math.sin(elapsed * 2.2) * 0.03, 0, -0.06);
      denis.leftArm.rotation.set(-0.92, 0.25, 0.14);
      this.rig.rod.root.rotation.set(0.52, 0, 0);
      this.rig.rod.setBend(0.06, 0);
      this.rig.line.visible = false;
      this.rig.bobber.visible = false;
      this.rig.underwaterShadow.visible = false;
    }

    // ── PHASE 2: CASTING (WIND-UP + WHIP + ARC FLIGHT + SPLASH) ──
    if (this.phase === 'casting') {
      const windupDur = 0.22;
      const throwDur = 0.42;

      if (this.phaseTimer < windupDur) {
        // Draw rod back over shoulder
        const p = this.phaseTimer / windupDur;
        denis.upperBody.rotation.set(-0.26 * p, -0.18 * p, 0);
        denis.rightArm.rotation.set(-1.12 - 1.25 * p, 0, -0.1);
        denis.leftArm.rotation.set(-0.7, 0.2, 0.15);
        this.rig.rod.setBend(-0.22 * p, 0);
        this.rig.bobber.visible = false;
        this.rig.line.visible = false;
      } else {
        const flightP = Math.min(1, (this.phaseTimer - windupDur) / throwDur);
        const whipEase = 1 - Math.pow(1 - Math.min(1, flightP * 1.9), 3);

        // Whip arm & torso forward
        denis.upperBody.rotation.set(-0.26 * (1 - whipEase) + 0.14 * whipEase, 0, 0);
        denis.rightArm.rotation.set(-2.37 + 1.55 * whipEase, 0, -0.06);
        denis.leftArm.rotation.set(-0.95, 0.28, 0.16);
        this.rig.rod.setBend(0.28 * (1 - flightP) + 0.08, 0);

        denis.group.updateMatrixWorld(true);
        this.rig.rod.tipMarker.getWorldPosition(_tipWorld);

        // Parabolic flying bobber + line arc!
        const arcH = Math.sin(flightP * Math.PI) * 3.4;
        this.bobberPos.lerpVectors(_tipWorld, this.bobberLanding, flightP);
        this.bobberPos.y += arcH;

        this.rig.bobber.position.copy(this.bobberPos);
        this.rig.bobber.visible = true;
        this.rig.line.visible = true;
        this.rig.updateLineCurve(_tipWorld, this.bobberPos, 0.65 * (1 - flightP), 0.15);

        if (flightP >= 1) {
          amazonAudio.playWaterPlop(false);
          this.rig.spawnRipple(this.bobberLanding.x, this.bobberLanding.z, 2.6, 0.95);
          this.rig.spawnSplash(this.bobberLanding.x, this.bobberLanding.y, this.bobberLanding.z, 14, 0.9);
          this.phase = 'waiting';
          this.phaseTimer = 0;
          this.rippleTimer = 0.85;
        }
      }
    }

    // ── PHASE 3: WAITING (GENTLE BOBBER + RIPPLES) ──
    if (this.phase === 'waiting') {
      denis.upperBody.rotation.set(
        THREE.MathUtils.damp(denis.upperBody.rotation.x, 0.04, 6, dt),
        0,
        0,
      );
      denis.rightArm.rotation.set(
        THREE.MathUtils.damp(denis.rightArm.rotation.x, -1.04, 6, dt),
        0,
        -0.06,
      );
      denis.leftArm.rotation.set(-0.96, 0.3, 0.16);
      this.rig.rod.setBend(0.09 + Math.sin(elapsed * 2.5) * 0.02, 0);

      const bobY = Math.sin(elapsed * 4.2) * 0.045;
      this.bobberPos.set(this.bobberLanding.x, this.bobberLanding.y + bobY, this.bobberLanding.z);
      this.rig.bobber.position.copy(this.bobberPos);
      this.rig.bobber.rotation.z = Math.sin(elapsed * 3.1) * 0.12;
      this.rig.bobber.visible = true;

      denis.group.updateMatrixWorld(true);
      this.rig.rod.tipMarker.getWorldPosition(_tipWorld);
      this.rig.line.visible = true;
      this.rig.updateLineCurve(_tipWorld, this.bobberPos, -0.55, 0.1);

      this.rippleTimer -= dt;
      if (this.rippleTimer <= 0) {
        this.rippleTimer = 1.25;
        this.rig.spawnRipple(this.bobberPos.x, this.bobberPos.z, 1.8, 0.9);
      }

      if (this.phaseTimer >= this.waitDurationSec) {
        this.hookedFish = rollFishCatch(this.spot.spec.municipality, gear.rodLevel, this.usedBait);
        this.phase = 'bite';
        this.phaseTimer = 0;
        amazonAudio.playFishBite();
        addTrauma(0.24);
        this.rig.spawnRipple(this.bobberPos.x, this.bobberPos.z, 3.6, 1.1);
        this.rig.spawnSplash(this.bobberPos.x, this.bobberPos.y, this.bobberPos.z, 20, 1.35);
      }
    }

    // ── PHASE 4: BITE ("FISGOU!" — BOBBER PLUNGES, ROD BENDS SHARPLY) ──
    if (this.phase === 'bite' && this.hookedFish) {
      const plunge = Math.min(1, this.phaseTimer / 0.25);
      this.bobberPos.set(
        this.bobberLanding.x + Math.sin(elapsed * 28) * 0.16,
        this.bobberLanding.y - 0.35 * plunge,
        this.bobberLanding.z,
      );
      this.rig.bobber.position.copy(this.bobberPos);
      this.rig.bobber.visible = plunge < 0.85;

      denis.upperBody.rotation.set(-0.22 * plunge, 0, 0);
      denis.rightArm.rotation.set(-1.38, 0, -0.06);
      denis.leftArm.rotation.set(-1.05, 0.34, 0.18);
      this.rig.rod.setBend(0.68 + Math.sin(elapsed * 24) * 0.08, 0);

      denis.group.updateMatrixWorld(true);
      this.rig.rod.tipMarker.getWorldPosition(_tipWorld);
      this.rig.line.visible = true;
      this.rig.updateLineCurve(_tipWorld, this.bobberPos, -0.05, 0.65);

      if (this.phaseTimer >= 0.56) {
        this.fight = createInitialFightState(this.hookedFish, gear.rodLevel);
        this.prevLateral = this.fight.lateralOffset;
        this.prevDistance = this.fight.distanceM;
        this.phase = 'fighting';
        this.phaseTimer = 0;
        this.rig.bobber.visible = false;
      }
    }

    // ── PHASE 5: FIGHTING THE FISH (SILHOUETTE, JUMPS, TAUT LINE, LEAN BACK & CRANK REEL!) ──
    if (this.phase === 'fighting' && this.fight && this.hookedFish) {
      const stepRes = stepFishingFight(
        this.fight,
        dt,
        this.isReeling,
        gear.rodLevel,
        gear.hasNet,
      );
      this.fight = stepRes.state;
      const f = this.fight;

      // Map fight distance cleanly into open water in front of the deck
      const distProgress = Math.max(0, Math.min(1.15, f.distanceM / Math.max(1, f.startDistanceM)));
      const visualForwardM = this.shoreDist + 1.15 + distProgress * (f.startDistanceM * 0.68);
      const fishX = this.deckPos.x + this.castDirX * visualForwardM + perpX * f.lateralOffset;
      const fishZ = this.deckPos.z + this.castDirZ * visualForwardM + perpZ * f.lateralOffset;
      const waterY = Math.max(0.06, getIslandHeightAt(fishX, fishZ).height + 0.05);

      // Compute fish swim velocity heading for realistic silhouette/fish turning
      const dLat = f.lateralOffset - this.prevLateral;
      const dDist = f.distanceM - this.prevDistance;
      const velX = this.castDirX * dDist + perpX * dLat;
      const velZ = this.castDirZ * dDist + perpZ * dLat;
      const swimYaw =
        Math.hypot(velX, velZ) > 0.001
          ? Math.atan2(velX, velZ)
          : this.castYaw + Math.PI + (f.lateralOffset > 0 ? 0.6 : -0.6);
      this.prevLateral = f.lateralOffset;
      this.prevDistance = f.distanceM;

      // 1. Underwater Fish Silhouette
      this.rig.underwaterShadow.visible = f.jumpPhase <= 0.02;
      this.rig.underwaterShadow.position.set(fishX, waterY + 0.04, fishZ);
      this.rig.underwaterShadow.rotation.y = swimYaw;
      const shScale = f.spec.scale * 1.18;
      this.rig.underwaterShadow.scale.set(shScale, 1, shScale);
      this.rig.shadowTail.rotation.z = Math.PI / 2 + Math.sin(elapsed * (f.fishPulling ? 22 : 11)) * 0.35;

      // 2. 3D Fish Model (visible breaking surface on leaps & splashes!)
      const fishRig = this.rig.fishModels[this.hookedFish.id];
      if (fishRig) {
        if (f.jumpPhase > 0) {
          fishRig.group.visible = true;
          fishRig.group.position.set(fishX, waterY + f.jumpHeightM, fishZ);
          const pitchArc = Math.cos(f.jumpPhase * Math.PI) * -0.95;
          fishRig.group.rotation.set(pitchArc, swimYaw, Math.sin(elapsed * 18) * 0.22);
          fishRig.tailPivot.rotation.y = Math.sin(elapsed * 30) * 0.65;
          fishRig.group.updateMatrixWorld(true);
          fishRig.mouthMarker.getWorldPosition(_targetWorld);
        } else {
          // Partly show dorsal/back skimming the surface when surging hard!
          const skimming = f.fishPulling && Math.sin(elapsed * 7.5) > 0.35;
          fishRig.group.visible = skimming;
          if (skimming) {
            fishRig.group.position.set(fishX, waterY - 0.04, fishZ);
            fishRig.group.rotation.set(0.12, swimYaw, 0);
            fishRig.tailPivot.rotation.y = Math.sin(elapsed * 24) * 0.55;
          }
          _targetWorld.set(fishX, waterY + 0.04, fishZ);
        }
      } else {
        _targetWorld.set(fishX, waterY + 0.04, fishZ);
      }

      // Splash VFX on jump takeoff, surges & continuous thrashing ripples
      if (stepRes.justJumped) {
        amazonAudio.playWaterPlop(true);
        this.rig.spawnSplash(fishX, waterY, fishZ, 22, 1.45);
        this.rig.spawnRipple(fishX, fishZ, 3.8, 1.0);
        addTrauma(0.18);
      } else if (stepRes.justStartedSurge) {
        amazonAudio.playWaterPlop(false);
        this.rig.spawnSplash(fishX, waterY, fishZ, 12, 1.0);
        this.rig.spawnRipple(fishX, fishZ, 2.8, 0.85);
      }

      this.rippleTimer -= dt;
      if (this.rippleTimer <= 0) {
        this.rippleTimer = f.fishPulling ? 0.28 : 0.65;
        this.rig.spawnRipple(fishX, fishZ, f.fishPulling ? 2.6 : 1.7, 0.72);
        if (f.fishPulling) {
          this.rig.spawnSplash(fishX, waterY, fishZ, 6, 0.75);
        }
      }

      // 3. Denis Fighting Pose: leans back against tension, turns slightly toward fish, cranks reel!
      const tension01 = f.tension / 100;
      const latBias = Math.max(-1, Math.min(1, f.lateralOffset / 4.2));
      const leanBack = -0.14 - tension01 * 0.34 - (this.isReeling ? 0.08 : 0);
      const braceSway = f.fishPulling ? Math.sin(elapsed * 16) * 0.035 : 0;

      denis.upperBody.rotation.set(
        THREE.MathUtils.damp(denis.upperBody.rotation.x, leanBack + braceSway, 10, dt),
        THREE.MathUtils.damp(denis.upperBody.rotation.y, -latBias * 0.24, 8, dt),
        latBias * 0.08,
      );
      denis.rightArm.rotation.set(-1.12 + tension01 * 0.14, 0, -0.05);

      // Left arm visibly cranks the spinning reel when reeling!
      if (this.isReeling) {
        denis.leftArm.rotation.set(
          -1.15 + Math.sin(f.reelAngle) * 0.24,
          0.38,
          0.18 + Math.cos(f.reelAngle) * 0.16,
        );
      } else {
        denis.leftArm.rotation.set(
          THREE.MathUtils.damp(denis.leftArm.rotation.x, -0.85, 8, dt),
          0.25,
          0.14,
        );
      }
      this.rig.rod.reelCrank.rotation.x = f.reelAngle;
      this.rig.rod.setBend(f.rodBend, -latBias * 0.85);

      // 4. Dynamic Taut 3D Line between bent rod tip and fighting fish!
      denis.group.updateMatrixWorld(true);
      this.rig.rod.tipMarker.getWorldPosition(_tipWorld);
      this.rig.line.visible = true;
      const sag = Math.max(-0.02, -0.85 * Math.pow(1 - tension01, 2));
      this.rig.updateLineCurve(_tipWorld, _targetWorld, sag, tension01);

      // 5. Audio: Reel ratchet ticks & Red-zone line strain creaks!
      if (this.isReeling) {
        this.reelAudioTimer -= dt;
        if (this.reelAudioTimer <= 0) {
          this.reelAudioTimer = 0.095;
          amazonAudio.playReelTick(tension01);
        }
      }
      if (f.tension >= 76) {
        this.creakAudioTimer -= dt;
        if (this.creakAudioTimer <= 0) {
          this.creakAudioTimer = 0.24;
          amazonAudio.playLineCreak(tension01);
        }
        if (f.tension >= 88) {
          addTrauma(0.08);
        }
      }

      // Check fight completion
      if (f.phase === 'caught') {
        this.phase = 'caught';
        this.phaseTimer = 0;
        this.isReeling = false;
        this.caughtQty = f.cleanCaptureBonus ? 2 : 1;
        amazonAudio.playFishCatch();
        this.rig.spawnSplash(fishX, waterY, fishZ, 24, 1.3);

        // Hide rod, line, shadow & mount the 3D fish trophy in Denis's raised hands!
        this.rig.hideAll();
        if (fishRig) {
          denis.trophyAnchor.add(fishRig.group);
          fishRig.group.position.set(0, 0, 0);
          // Turn fish sideways so full colorful silhouette & markings face camera!
          fishRig.group.rotation.set(0, Math.PI / 2, 0.14);
          fishRig.group.visible = true;
        }
      } else if (f.phase === 'escaped') {
        this.phase = 'escaped';
        this.phaseTimer = 0;
        this.isReeling = false;
        this.escapeReason = f.escapeReason;
        if (f.escapeReason === 'snapped') {
          amazonAudio.playLineSnap();
          addTrauma(0.32);
        } else {
          amazonAudio.playWrong();
        }
        this.rig.line.visible = false;
        this.rig.bobber.visible = false;
        this.rig.underwaterShadow.visible = false;
        if (fishRig) fishRig.group.visible = false;
      }
    }

    // ── PHASE 6: CAUGHT — TROPHY POSE (DENIS HOLDS 3D FISH UP FOR CAMERA!) ──
    if (this.phase === 'caught' && this.hookedFish) {
      denis.upperBody.rotation.set(
        THREE.MathUtils.damp(denis.upperBody.rotation.x, -0.05, 6, dt),
        THREE.MathUtils.damp(denis.upperBody.rotation.y, 0, 6, dt),
        0,
      );
      // Both arms extended forward holding the captured 3D fish proudly below face!
      denis.leftArm.rotation.set(
        THREE.MathUtils.damp(denis.leftArm.rotation.x, -1.36, 8, dt),
        0.24,
        0.18,
      );
      denis.rightArm.rotation.set(
        THREE.MathUtils.damp(denis.rightArm.rotation.x, -1.36, 8, dt),
        -0.24,
        -0.18,
      );

      const fishRig = this.rig.fishModels[this.hookedFish.id];
      if (fishRig) {
        // Gentle proud bob & tail wiggle while held up!
        fishRig.group.position.y = Math.sin(elapsed * 4.2) * 0.05;
        fishRig.group.rotation.z = 0.1 + Math.sin(elapsed * 5.2) * 0.06;
        fishRig.tailPivot.rotation.y = Math.sin(elapsed * 11) * 0.35;
      }
    }

    // ── PHASE 7: ESCAPED ──
    if (this.phase === 'escaped') {
      denis.upperBody.rotation.set(THREE.MathUtils.damp(denis.upperBody.rotation.x, 0.14, 5, dt), 0, 0);
      denis.rightArm.rotation.set(THREE.MathUtils.damp(denis.rightArm.rotation.x, -0.75, 5, dt), 0, -0.08);
      denis.leftArm.rotation.set(THREE.MathUtils.damp(denis.leftArm.rotation.x, -0.45, 5, dt), 0.1, 0.1);
      this.rig.rod.setBend(0.04, 0);
    }

    // ── CINEMATIC FISHING CAMERA (OVER-THE-SHOULDER & TROPHY FRONT HERO SHOT!) ──
    if (this.phase === 'caught' && this.hookedFish) {
      // Smooth front hero close-up showing Denis's face/hat AND the colorful 3D fish cleanly above the HUD card!
      const spec = getFishVisualSpec(this.hookedFish.id);
      const frontDist = 4.15 + spec.scale * 0.65;
      _camGoal.set(
        this.deckPos.x + this.castDirX * frontDist + perpX * 0.72,
        this.deckPos.y + 2.25,
        this.deckPos.z + this.castDirZ * frontDist + perpZ * 0.72,
      );
      _lookGoal.set(
        this.deckPos.x + this.castDirX * 0.42,
        this.deckPos.y + 1.38,
        this.deckPos.z + this.castDirZ * 0.42,
      );
      camera.fov = THREE.MathUtils.damp(camera.fov, 46, 6, dt);
    } else {
      // Intimate Over-The-Shoulder camera behind Denis's shoulder overlooking rod, reel & river!
      const latTrack = this.fight ? this.fight.lateralOffset * 0.34 : 0;
      const shoulderBack = 3.75;
      const shoulderRight = -1.52;
      _camGoal.set(
        this.deckPos.x - this.castDirX * shoulderBack + perpX * shoulderRight,
        this.deckPos.y + 2.75,
        this.deckPos.z - this.castDirZ * shoulderBack + perpZ * shoulderRight,
      );
      const lookForward = this.shoreDist + 5.6;
      _lookGoal.set(
        this.deckPos.x + this.castDirX * lookForward + perpX * latTrack,
        this.deckPos.y + 0.35,
        this.deckPos.z + this.castDirZ * lookForward + perpZ * latTrack,
      );
      camera.fov = THREE.MathUtils.damp(camera.fov, this.phase === 'fighting' ? 50 : 48, 6.5, dt);
    }

    camera.updateProjectionMatrix();
    camPos.x = THREE.MathUtils.damp(camPos.x, _camGoal.x, 7.4, dt);
    camPos.y = THREE.MathUtils.damp(camPos.y, _camGoal.y, 7.4, dt);
    camPos.z = THREE.MathUtils.damp(camPos.z, _camGoal.z, 7.4, dt);
    camLook.x = THREE.MathUtils.damp(camLook.x, _lookGoal.x, 8.2, dt);
    camLook.y = THREE.MathUtils.damp(camLook.y, _lookGoal.y, 8.2, dt);
    camLook.z = THREE.MathUtils.damp(camLook.z, _lookGoal.z, 8.2, dt);

    _prevFishPos.copy(camPos);
  }

  public getTelemetry(): LiveFishingTelemetry | null {
    if (!this.active || !this.spot) return null;
    const f = this.fight;
    return {
      active: true,
      spotId: this.spot.spec.id,
      spotLabel: this.spot.spec.label,
      waterType: this.spot.spec.waterType,
      municipality: this.spot.spec.municipality,
      phase: this.phase,
      tension: f ? Math.round(f.tension) : 0,
      redZoneRatio: f ? Math.min(1, f.redZoneSec / Math.max(0.1, f.maxRedZoneSec)) : 0,
      slackRatio: f ? Math.min(1, f.slackSec / Math.max(0.1, f.maxSlackSec)) : 0,
      distanceM: f ? Number(f.distanceM.toFixed(1)) : 0,
      startDistanceM: f ? f.startDistanceM : 12,
      fishPulling: f ? f.fishPulling : false,
      isReeling: this.isReeling,
      fishJumping: f ? f.jumpPhase > 0 : false,
      escapeReason: this.escapeReason,
      caughtFishId: this.phase === 'caught' && this.hookedFish ? (this.hookedFish.id as TradeItemId) : null,
      caughtQty: this.caughtQty,
      caughtSizeCm: this.phase === 'caught' && f ? f.sizeCm : null,
      cleanCaptureBonus: f ? f.cleanCaptureBonus : false,
    };
  }

  public dispose(): void {
    this.rig.dispose();
  }
}
