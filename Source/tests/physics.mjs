import assert from 'node:assert/strict';
import * as T from 'three';
import {
  testCircleCircle,
  testCircleOBB,
  testOBBOBB,
  resolveImpulse,
  resolveStaticWall,
} from '../src/physics.js';
import { specOf, PERSON_MASS, PERSON_RADIUS } from '../src/vehicles.js';
import { createWorld, canMove, hitTreeAt } from '../src/world.js';
import { rides } from '../src/layout.js';
import { life } from '../src/life.js';

const approx = (a, b, eps = 1e-4, msg = '') =>
  assert(Math.abs(a - b) <= eps, `${msg}: expected ${a} ≈ ${b} (diff ${Math.abs(a - b)})`);

// 1. Person vs Person shoulder bump: exact conservation of linear momentum & no overlap
{
  const a = { x: 0, z: 0, vx: 4.5, vz: 0, mass: PERSON_MASS, radius: PERSON_RADIUS, restitution: 0.25, friction: 0.2 };
  const b = { x: 0.72, z: 0, vx: -1.5, vz: 0, mass: PERSON_MASS, radius: PERSON_RADIUS, restitution: 0.25, friction: 0.2 };
  const pBefore = a.mass * a.vx + b.mass * b.vx;
  const keBefore = 0.5 * a.mass * a.vx ** 2 + 0.5 * b.mass * b.vx ** 2;
  const hit = testCircleCircle(a.x, a.z, a.radius, b.x, b.z, b.radius);
  assert(hit && hit.overlap > 0.1, 'expected circle overlap');
  const res = resolveImpulse(a, b, hit);
  const pAfter = a.mass * a.vx + b.mass * b.vx;
  const keAfter = 0.5 * a.mass * a.vx ** 2 + 0.5 * b.mass * b.vx ** 2;
  approx(pAfter, pBefore, 1e-4, 'person-person momentum');
  assert(keAfter <= keBefore + 1e-4, 'energy must not increase');
  assert(res.impulse > 0 && res.impactSpeed === 6, 'closing speed = 6 m/s');
  approx(b.vx - a.vx, 0.25 * 6, 1e-4, 'exact restitution separation speed');
  assert(a.vx < 1 && b.vx > 2, 'both people must recoil apart');
  assert(testCircleCircle(a.x, a.z, a.radius, b.x, b.z, b.radius) === null || (b.x - a.x) > 0.88, 'bodies separated');
}

// 2. GT Coupé (1420 kg) vs Cargo Truck (6800 kg): mass ratio & momentum conservation
{
  const coupeSpec = specOf('car');
  const truckSpec = specOf('truck');
  const car = { x: 100, z: 409, vx: 20, vz: 0, angle: Math.PI / 2, angVel: 0, mass: coupeSpec.mass, halfW: coupeSpec.halfW, halfL: coupeSpec.halfL, restitution: coupeSpec.restitution, friction: 0.35 };
  const truck = { x: 104.2, z: 409, vx: 0, vz: 0, angle: Math.PI / 2, angVel: 0, mass: truckSpec.mass, halfW: truckSpec.halfW, halfL: truckSpec.halfL, restitution: truckSpec.restitution, friction: 0.35 };
  const pBefore = car.mass * car.vx + truck.mass * truck.vx;
  const hit = testOBBOBB(car.x, car.z, car.angle, car.halfW, car.halfL, truck.x, truck.z, truck.angle, truck.halfW, truck.halfL);
  assert(hit, 'expected head-on OBB collision');
  const res = resolveImpulse(car, truck, hit);
  const pAfter = car.mass * car.vx + truck.mass * truck.vx;
  approx(pAfter, pBefore, 1e-2, 'car-truck momentum');
  const e2 = Math.min(coupeSpec.restitution, truckSpec.restitution);
  approx(truck.vx - car.vx, e2 * 20, 1e-3, 'exact inelastic restitution separation');
  assert(car.vx < 1 && truck.vx > 3.5 && truck.vx < 4.5, 'heavy truck takes minor push while coupe loses 96% speed');
  assert(res.impulse > 20000, 'substantial impulse generated');
}

// 3. GT Coupé (1420 kg) vs Scooter (185 kg): scooter launches strongly along impact normal
{
  const cSp = specOf('car'), sSp = specOf('scooter');
  const car = { x: 0, z: 0, vx: 15, vz: 0, angle: Math.PI / 2, angVel: 0, mass: cSp.mass, halfW: cSp.halfW, halfL: cSp.halfL, restitution: cSp.restitution, friction: 0.3 };
  const scooter = { x: 2.45, z: 0.4, vx: 0, vz: 0, angle: 0, angVel: 0, mass: sSp.mass, halfW: sSp.halfW, halfL: sSp.halfL, restitution: sSp.restitution, friction: 0.3 };
  const hit = testOBBOBB(car.x, car.z, car.angle, car.halfW, car.halfL, scooter.x, scooter.z, scooter.angle, scooter.halfW, scooter.halfL);
  assert(hit, 'expected coupe-scooter collision');
  const res = resolveImpulse(car, scooter, hit);
  assert(scooter.vx > 14, 'light scooter should launch forward');
  assert(car.vx > 11 && car.vx < 15, 'heavy coupe should barely slow');
  assert(Math.abs(scooter.angVel) > 0, 'off-center hit should induce yaw torque');
  assert(res.cx > 1.0 && res.cx < 3.0, 'contact point between bumpers');
}

// 4. Circle (person) vs rotated OBB (truck flat side)
{
  const tSp = specOf('truck');
  // Truck faces +X (angle=PI/2): length along X is halfL=2.96, width along Z is halfW=1.24
  assert(testCircleOBB(0, 1.9, PERSON_RADIUS, 0, 0, Math.PI / 2, tSp.halfW, tSp.halfL) === null, 'should clear side of truck');
  const sideHit = testCircleOBB(0, 1.5, PERSON_RADIUS, 0, 0, Math.PI / 2, tSp.halfW, tSp.halfL);
  assert(sideHit, 'should hit side of truck');
  approx(sideHit.nx, 0, 1e-4, 'side normal X');
  approx(sideHit.nz, -1, 1e-4, 'side normal Z pointing person -> truck');
  approx(sideHit.overlap, 0.2, 1e-4, 'side overlap depth');
}

// 5. Static wall bounce + tangential slide preservation
{
  const wall = resolveStaticWall(12, 8, -1, 0, 0.25, 0.2);
  assert(wall.vx < 0 && wall.vx > -4, 'should rebound back off wall');
  approx(wall.vz, 6.4, 1e-4, 'should slide tangentially with friction');
  approx(wall.impactSpeed, 12, 1e-4, 'normal impact speed');
}

// 6. Full integration check with life.js traffic chain-reaction physics
{
  const scene = new T.Scene();
  const world = createWorld(scene, true, true);
  const sim = life(scene, world, false);
  // Compare with the authored fleet (now includes cargo cycle and buses).
  assert(sim.traffic.length === 36 && sim.walkers.length >= 16);
  assert(rides.length >= 16);
  assert.deepEqual(sim.fleet.map(v=>[v.name,v.ride]),rides.map(v=>[v.name,v.ride]));
  const a = sim.traffic[0], b = sim.traffic[2];
  a.x = 400; a.z = 409; a.laneZ = 409; a.vx = 18; a.vz = 0; a.hitTimer = 1.2;
  b.x = 403.5; b.z = 409; b.laneZ = 409; b.vx = 0; b.vz = 0; b.hitTimer = 0;
  sim.tick({ x: 400, z: 420 }, 1.0, 0.05, 'day', new Map());
  assert(b.hitTimer > 0, 'chain-reaction traffic hit must trigger physics state on second car');
  assert(b.vx > 0, 'second car must gain velocity from momentum transfer');

  // 7. Solid tree trunks must block movement and register with hitTreeAt
  assert(world.trunks.length > 50, 'expected township trees');
  const tree = world.trunks[0];
  assert(!canMove(tree.x, tree.z, world.obstacles, 0.5), 'tree trunk must be solid');
  assert(hitTreeAt(tree.x, tree.z, world.obstacles, 0.6)?.tree === true, 'hitTreeAt must detect tree trunk');

  // 8. Every moving traffic vehicle can be claimed as a drivable ride
  const t0 = sim.traffic[1];
  const prevFleet = sim.fleet.length;
  const oldRoot = t0.g;
  const claimed = sim.claimTraffic(t0);
  assert(claimed.root === oldRoot && sim.fleet.length === prevFleet + 1, 'claimTraffic must transfer live car to fleet');
  assert(t0.g !== oldRoot, 'claimTraffic must respawn a replacement traffic car');

  // 9. Static parked car slot can be claimed & unblocked once
  const mockObs = { x: 200, z: 200, w: 2.2, d: 4.5 };
  const freshObs = [mockObs];
  const mockParked = { x: 200, z: 200, a: Math.PI, color: '#334455', kind: 'car', obs: mockObs };
  assert(!canMove(200, 200, freshObs, 0.5), 'unclaimed parked car must block movement');
  const spawned = sim.spawnParkedRide(mockParked);
  assert(spawned && spawned.ride === 'car' && mockObs.skip === true, 'spawnParkedRide must spawn car & free obstacle');
  assert(canMove(200, 200, freshObs, 0.5), 'claimed parked car slot must become passable');
  assert(sim.spawnParkedRide(mockParked) === null, 'cannot double-claim a parked car');
}

console.log('PASS: SAT OBB/circle collisions, momentum conservation, mass ratios, torque, wall bounce, traffic pile-ups, solid trees, and claimable traffic/parked rides');
