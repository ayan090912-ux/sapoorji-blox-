// Single source of truth for all drivable vehicle classes, physics & camera metrics
export const VEHICLE_SPECS = {
  cycle:          { label: 'City Cycle',     speed: 14, radius: 0.65, camDist: 6.2,  dismount: 1.7, motor: false, enclosed: false, cycle: true },
  mtb:            { label: 'Mountain Bike',  speed: 17, radius: 0.68, camDist: 6.4,  dismount: 1.7, motor: false, enclosed: false, cycle: true },
  delivery_cycle: { label: 'Cargo Cycle',    speed: 13, radius: 0.78, camDist: 6.8,  dismount: 1.9, motor: false, enclosed: false, cycle: true },
  scooter:        { label: 'Scooter',        speed: 25, radius: 0.72, camDist: 7.0,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  bike:           { label: 'Street Bike',    speed: 27, radius: 0.72, camDist: 7.2,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  commuter_bike:  { label: 'Commuter Bike',  speed: 26, radius: 0.72, camDist: 7.2,  dismount: 1.8, motor: true,  enclosed: false, cycle: true },
  sportbike:      { label: 'Sports Bike',    speed: 34, radius: 0.75, camDist: 7.6,  dismount: 1.9, motor: true,  enclosed: false, cycle: true },
  auto:           { label: 'Auto Rickshaw',  speed: 22, radius: 1.05, camDist: 10.5, dismount: 2.3, motor: true,  enclosed: true,  cycle: false },
  hatchback:      { label: 'Hatchback',      speed: 31, radius: 1.18, camDist: 12.2, dismount: 2.6, motor: true,  enclosed: true,  cycle: false },
  car:            { label: 'GT Coupé',          speed: 33, radius: 1.24, camDist: 13.0, dismount: 2.7, motor: true,  enclosed: true,  cycle: false },
  suv:            { label: 'SUV',            speed: 30, radius: 1.32, camDist: 14.2, dismount: 2.9, motor: true,  enclosed: true,  cycle: false },
  van:            { label: 'Cargo Van',      speed: 26, radius: 1.34, camDist: 14.8, dismount: 3.0, motor: true,  enclosed: true,  cycle: false },
  pickup:         { label: 'Pickup Truck',   speed: 28, radius: 1.38, camDist: 15.2, dismount: 3.1, motor: true,  enclosed: true,  cycle: false },
  truck:          { label: 'Cargo Truck',    speed: 23, radius: 1.56, camDist: 18.0, dismount: 3.5, motor: true,  enclosed: true,  cycle: false },
};

export const specOf = (kind) => VEHICLE_SPECS[kind] || VEHICLE_SPECS.car;
export const isEnclosed = (kind) => Boolean(VEHICLE_SPECS[kind]?.enclosed);
export const isTwoWheeler = (kind) => Boolean(VEHICLE_SPECS[kind]?.cycle);
export const isMotorized = (kind) => Boolean(VEHICLE_SPECS[kind]?.motor);
export const isCycleKind = (kind) => kind === 'cycle' || kind === 'mtb' || kind === 'delivery_cycle';
