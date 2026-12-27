// Single source of truth for all drivable vehicle classes, physics & camera metrics
export const VEHICLE_SPECS = {
  cycle:          { label: 'City Cycle',     speed: 14, radius: 0.65, halfW: 0.42, halfL: 1.00, mass: 85,   restitution: 0.30, camDist: 6.2,  dismount: 1.7, motor: false, enclosed: false, cycle: true },
  mtb:            { label: 'Mountain Bike',  speed: 17, radius: 0.68, halfW: 0.44, halfL: 1.00, mass: 88,   restitution: 0.30, camDist: 6.4,  dismount: 1.7, motor: false, enclosed: false, cycle: true },
  delivery_cycle: { label: 'Cargo Cycle',    speed: 13, radius: 0.78, halfW: 0.52, halfL: 1.12, mass: 115,  restitution: 0.28, camDist: 6.8,  dismount: 1.9, motor: false, enclosed: false, cycle: true },
  scooter:        { label: 'Scooter',        speed: 25, radius: 0.72, halfW: 0.48, halfL: 1.02, mass: 185,  restitution: 0.28, camDist: 7.0,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  bike:           { label: 'Street Bike',    speed: 27, radius: 0.72, halfW: 0.48, halfL: 1.08, mass: 215,  restitution: 0.28, camDist: 7.2,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  commuter_bike:  { label: 'Commuter Bike',  speed: 26, radius: 0.72, halfW: 0.48, halfL: 1.08, mass: 215,  restitution: 0.28, camDist: 7.2,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  sportbike:      { label: 'Sports Bike',    speed: 34, radius: 0.75, halfW: 0.50, halfL: 1.12, mass: 265,  restitution: 0.32, camDist: 7.6,  dismount: 1.9, motor: true,  enclosed: false, cycle: true },
  auto:           { label: 'Auto Rickshaw',  speed: 22, radius: 1.05, halfW: 0.86, halfL: 1.48, mass: 480,  restitution: 0.26, camDist: 10.5, dismount: 2.3, motor: true,  enclosed: true,  cycle: false },
  taxi:           { label: 'Yellow Taxi',    speed: 30, radius: 1.24, halfW: 0.92, halfL: 2.15, mass: 1280, restitution: 0.25, camDist: 12.6, dismount: 2.7, motor: true,  enclosed: true,  cycle: false },
  hatchback:      { label: 'Hatchback',      speed: 31, radius: 1.18, halfW: 1.02, halfL: 2.02, mass: 1080, restitution: 0.24, camDist: 12.2, dismount: 2.6, motor: true,  enclosed: true,  cycle: false },
  car:            { label: 'GT Coupé',       speed: 33, radius: 1.24, halfW: 1.06, halfL: 2.26, mass: 1420, restitution: 0.26, camDist: 13.0, dismount: 2.7, motor: true,  enclosed: true,  cycle: false },
  thar:           { label: 'Mahindra Thar',  speed: 31, radius: 1.32, halfW: 1.08, halfL: 2.18, mass: 1920, restitution: 0.24, camDist: 13.8, dismount: 2.8, motor: true,  enclosed: true,  cycle: false },
  roxx:           { label: 'Thar Roxx 5D',   speed: 32, radius: 1.36, halfW: 1.12, halfL: 2.48, mass: 2150, restitution: 0.22, camDist: 14.6, dismount: 2.9, motor: true,  enclosed: true,  cycle: false },
  suv:            { label: 'SUV',            speed: 30, radius: 1.32, halfW: 1.12, halfL: 2.36, mass: 2050, restitution: 0.22, camDist: 14.2, dismount: 2.9, motor: true,  enclosed: true,  cycle: false },
  van:            { label: 'Cargo Van',      speed: 26, radius: 1.34, halfW: 1.12, halfL: 2.44, mass: 2450, restitution: 0.20, camDist: 14.8, dismount: 3.0, motor: true,  enclosed: true,  cycle: false },
  pickup:         { label: 'Pickup Truck',   speed: 28, radius: 1.38, halfW: 1.16, halfL: 2.60, mass: 2650, restitution: 0.20, camDist: 15.2, dismount: 3.1, motor: true,  enclosed: true,  cycle: false },
  truck:          { label: 'Cargo Truck',    speed: 23, radius: 1.56, halfW: 1.24, halfL: 2.96, mass: 6800, restitution: 0.16, camDist: 18.0, dismount: 3.5, motor: true,  enclosed: true,  cycle: false },
  bus:            { label: 'Kolkata Bus',    speed: 24, radius: 1.72, halfW: 1.24, halfL: 3.85, mass: 9600, restitution: 0.14, camDist: 20.5, dismount: 3.7, motor: true,  enclosed: true,  cycle: false },
};

export const PERSON_MASS = 72;
export const PERSON_RADIUS = 0.46;

export const specOf = (kind) => VEHICLE_SPECS[kind] || VEHICLE_SPECS.car;
export const isEnclosed = (kind) => Boolean(VEHICLE_SPECS[kind]?.enclosed);
export const isTwoWheeler = (kind) => Boolean(VEHICLE_SPECS[kind]?.cycle);
export const isMotorized = (kind) => Boolean(VEHICLE_SPECS[kind]?.motor);
export const isCycleKind = (kind) => kind === 'cycle' || kind === 'mtb' || kind === 'delivery_cycle';
