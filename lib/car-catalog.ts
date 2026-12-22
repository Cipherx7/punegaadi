import type { CarBodyType } from './car-validation';

export interface CarBrandItem {
  id: string;
  name: string;
  monogram: string;
  bgClass: string;
  textClass: string;
  popular?: boolean;
}

export interface CarVariantOption {
  name: string;
  fuel?: string;
  transmission?: 'Manual' | 'Automatic';
}

export interface CarModelOption {
  name: string;
  bodyType: CarBodyType;
  startYear: number;
  endYear?: number;
  defaultFuel?: string;
  variants: readonly CarVariantOption[];
}

export interface CarColorOption {
  name: string;
  swatchClass: string;
  lightSwatch?: boolean;
}

/**
 * Complete catalog of 81 car brands in requested order with distinctive emblem styling.
 */
export const CAR_BRANDS: readonly CarBrandItem[] = [
  { id: 'maruti-suzuki', name: 'Maruti Suzuki', monogram: 'MS', bgClass: 'bg-blue-700', textClass: 'text-white', popular: true },
  { id: 'hyundai', name: 'Hyundai', monogram: 'H', bgClass: 'bg-sky-900', textClass: 'text-white', popular: true },
  { id: 'mahindra', name: 'Mahindra', monogram: 'M', bgClass: 'bg-red-700', textClass: 'text-white', popular: true },
  { id: 'tata', name: 'Tata', monogram: 'T', bgClass: 'bg-blue-800', textClass: 'text-white', popular: true },
  { id: 'honda', name: 'Honda', monogram: 'H', bgClass: 'bg-red-600', textClass: 'text-white', popular: true },
  { id: 'toyota', name: 'Toyota', monogram: 'T', bgClass: 'bg-rose-700', textClass: 'text-white', popular: true },
  { id: 'renault', name: 'Renault', monogram: 'R', bgClass: 'bg-amber-500', textClass: 'text-slate-950', popular: true },
  { id: 'ford', name: 'Ford', monogram: 'F', bgClass: 'bg-indigo-800', textClass: 'text-white', popular: true },
  { id: 'volkswagen', name: 'Volkswagen', monogram: 'VW', bgClass: 'bg-blue-950', textClass: 'text-white', popular: true },
  { id: 'kia', name: 'Kia', monogram: 'KIA', bgClass: 'bg-zinc-950', textClass: 'text-white', popular: true },
  { id: 'skoda', name: 'Skoda', monogram: 'SK', bgClass: 'bg-emerald-800', textClass: 'text-white', popular: true },
  { id: 'chevrolet', name: 'Chevrolet', monogram: 'CH', bgClass: 'bg-amber-600', textClass: 'text-white', popular: true },
  { id: 'mercedes-benz', name: 'Mercedes-Benz', monogram: 'MB', bgClass: 'bg-slate-800', textClass: 'text-white', popular: true },
  { id: 'nissan', name: 'Nissan', monogram: 'N', bgClass: 'bg-zinc-800', textClass: 'text-white', popular: true },
  { id: 'mg', name: 'MG', monogram: 'MG', bgClass: 'bg-red-800', textClass: 'text-white', popular: true },
  { id: 'bmw', name: 'BMW', monogram: 'BMW', bgClass: 'bg-sky-700', textClass: 'text-white', popular: true },
  { id: 'audi', name: 'Audi', monogram: 'AU', bgClass: 'bg-neutral-900', textClass: 'text-white', popular: true },
  { id: 'jeep', name: 'Jeep', monogram: 'JP', bgClass: 'bg-stone-800', textClass: 'text-white', popular: true },
  { id: 'datsun', name: 'Datsun', monogram: 'D', bgClass: 'bg-blue-600', textClass: 'text-white' },
  { id: 'fiat', name: 'Fiat', monogram: 'F', bgClass: 'bg-rose-800', textClass: 'text-white' },
  { id: 'volvo', name: 'Volvo', monogram: 'V', bgClass: 'bg-slate-900', textClass: 'text-white' },
  { id: 'land-rover', name: 'Land Rover', monogram: 'LR', bgClass: 'bg-emerald-900', textClass: 'text-white' },
  { id: 'jaguar', name: 'Jaguar', monogram: 'JG', bgClass: 'bg-zinc-900', textClass: 'text-amber-300' },
  { id: 'mitsubishi', name: 'Mitsubishi', monogram: 'MT', bgClass: 'bg-red-600', textClass: 'text-white' },
  { id: 'citroen', name: 'Citroen', monogram: 'CT', bgClass: 'bg-rose-700', textClass: 'text-white' },
  { id: 'force-motors', name: 'Force Motors', monogram: 'FM', bgClass: 'bg-slate-700', textClass: 'text-white' },
  { id: 'isuzu', name: 'Isuzu', monogram: 'IZ', bgClass: 'bg-red-700', textClass: 'text-white' },
  { id: 'porsche', name: 'Porsche', monogram: 'P', bgClass: 'bg-amber-700', textClass: 'text-white' },
  { id: 'mini', name: 'Mini', monogram: 'MN', bgClass: 'bg-zinc-950', textClass: 'text-white' },
  { id: 'ssangyong', name: 'Ssangyong', monogram: 'SY', bgClass: 'bg-slate-800', textClass: 'text-white' },
  { id: 'mahindra-renault', name: 'Mahindra-Renault', monogram: 'MR', bgClass: 'bg-red-800', textClass: 'text-amber-200' },
  { id: 'rolls-royce', name: 'Rolls-Royce', monogram: 'RR', bgClass: 'bg-slate-950', textClass: 'text-slate-100' },
  { id: 'hindustan-motors', name: 'Hindustan Motors', monogram: 'HM', bgClass: 'bg-emerald-700', textClass: 'text-white' },
  { id: 'maserati', name: 'Maserati', monogram: 'MS', bgClass: 'bg-blue-950', textClass: 'text-amber-200' },
  { id: 'lamborghini', name: 'Lamborghini', monogram: 'LB', bgClass: 'bg-zinc-950', textClass: 'text-amber-400' },
  { id: 'morris', name: 'Morris', monogram: 'MO', bgClass: 'bg-red-900', textClass: 'text-white' },
  { id: 'byd', name: 'BYD', monogram: 'BYD', bgClass: 'bg-sky-800', textClass: 'text-white' },
  { id: 'lexus', name: 'Lexus', monogram: 'L', bgClass: 'bg-slate-900', textClass: 'text-white' },
  { id: 'icml', name: 'ICML', monogram: 'IC', bgClass: 'bg-blue-900', textClass: 'text-white' },
  { id: 'bentley', name: 'Bentley', monogram: 'B', bgClass: 'bg-emerald-950', textClass: 'text-white' },
  { id: 'ferrari', name: 'Ferrari', monogram: 'FE', bgClass: 'bg-red-600', textClass: 'text-yellow-300' },
  { id: 'premier', name: 'Premier', monogram: 'PR', bgClass: 'bg-stone-700', textClass: 'text-white' },
  { id: 'bugatti', name: 'Bugatti', monogram: 'EB', bgClass: 'bg-blue-700', textClass: 'text-white' },
  { id: 'hummer', name: 'Hummer', monogram: 'HU', bgClass: 'bg-amber-600', textClass: 'text-slate-950' },
  { id: 'ashok-leyland', name: 'Ashok Leyland', monogram: 'AL', bgClass: 'bg-indigo-900', textClass: 'text-white' },
  { id: 'saab', name: 'SAAB', monogram: 'SB', bgClass: 'bg-blue-900', textClass: 'text-white' },
  { id: 'mazda', name: 'Mazda', monogram: 'MZ', bgClass: 'bg-rose-800', textClass: 'text-white' },
  { id: 'dodge', name: 'Dodge', monogram: 'DG', bgClass: 'bg-red-700', textClass: 'text-white' },
  { id: 'eicher-polaris', name: 'Eicher Polaris', monogram: 'EP', bgClass: 'bg-orange-700', textClass: 'text-white' },
  { id: 'smart', name: 'Smart', monogram: 'SM', bgClass: 'bg-amber-500', textClass: 'text-slate-950' },
  { id: 'maybach', name: 'Maybach', monogram: 'MM', bgClass: 'bg-neutral-950', textClass: 'text-amber-200' },
  { id: 'dc', name: 'DC', monogram: 'DC', bgClass: 'bg-zinc-900', textClass: 'text-red-400' },
  { id: 'aston-martin', name: 'Aston Martin', monogram: 'AM', bgClass: 'bg-emerald-900', textClass: 'text-white' },
  { id: 'subaru', name: 'Subaru', monogram: 'SU', bgClass: 'bg-blue-800', textClass: 'text-amber-300' },
  { id: 'austin', name: 'Austin', monogram: 'AU', bgClass: 'bg-stone-700', textClass: 'text-white' },
  { id: 'cadillac', name: 'Cadillac', monogram: 'CD', bgClass: 'bg-slate-800', textClass: 'text-amber-300' },
  { id: 'caterham', name: 'Caterham', monogram: 'CT', bgClass: 'bg-green-800', textClass: 'text-yellow-300' },
  { id: 'chrysler', name: 'Chrysler', monogram: 'CR', bgClass: 'bg-slate-900', textClass: 'text-white' },
  { id: 'daewoo', name: 'Daewoo', monogram: 'DW', bgClass: 'bg-sky-800', textClass: 'text-white' },
  { id: 'denza', name: 'Denza', monogram: 'DZ', bgClass: 'bg-cyan-900', textClass: 'text-white' },
  { id: 'gmc', name: 'GMC', monogram: 'GMC', bgClass: 'bg-red-700', textClass: 'text-white' },
  { id: 'haval', name: 'Haval', monogram: 'HV', bgClass: 'bg-zinc-900', textClass: 'text-white' },
  { id: 'holden', name: 'Holden', monogram: 'HL', bgClass: 'bg-red-800', textClass: 'text-white' },
  { id: 'humber', name: 'Humber', monogram: 'HB', bgClass: 'bg-stone-800', textClass: 'text-white' },
  { id: 'lotus', name: 'Lotus', monogram: 'LT', bgClass: 'bg-emerald-800', textClass: 'text-yellow-300' },
  { id: 'maini', name: 'Maini', monogram: 'MI', bgClass: 'bg-teal-700', textClass: 'text-white' },
  { id: 'mclaren', name: 'McLaren', monogram: 'MC', bgClass: 'bg-orange-600', textClass: 'text-white' },
  { id: 'mean-metal-motors', name: 'Mean Metal Motors', monogram: 'MM', bgClass: 'bg-zinc-900', textClass: 'text-orange-400' },
  { id: 'ola', name: 'OLA', monogram: 'OLA', bgClass: 'bg-zinc-950', textClass: 'text-lime-400' },
  { id: 'opel', name: 'Opel', monogram: 'OP', bgClass: 'bg-amber-500', textClass: 'text-slate-950' },
  { id: 'peugeot', name: 'Peugeot', monogram: 'PG', bgClass: 'bg-blue-950', textClass: 'text-white' },
  { id: 'pontiac', name: 'Pontiac', monogram: 'PT', bgClass: 'bg-red-700', textClass: 'text-white' },
  { id: 'pravaig', name: 'Pravaig', monogram: 'PV', bgClass: 'bg-slate-950', textClass: 'text-white' },
  { id: 'san', name: 'San', monogram: 'SN', bgClass: 'bg-slate-700', textClass: 'text-white' },
  { id: 'sipani', name: 'Sipani', monogram: 'SP', bgClass: 'bg-stone-700', textClass: 'text-white' },
  { id: 'standard', name: 'Standard', monogram: 'ST', bgClass: 'bg-indigo-900', textClass: 'text-white' },
  { id: 'studebaker', name: 'Studebaker', monogram: 'SB', bgClass: 'bg-red-900', textClass: 'text-white' },
  { id: 'tesla', name: 'Tesla', monogram: 'T', bgClass: 'bg-red-600', textClass: 'text-white' },
  { id: 'vinfast', name: 'VinFast', monogram: 'VF', bgClass: 'bg-blue-700', textClass: 'text-white' },
  { id: 'willys', name: 'Willys', monogram: 'WL', bgClass: 'bg-stone-700', textClass: 'text-white' },
  { id: 'zeekr', name: 'Zeekr', monogram: 'ZK', bgClass: 'bg-zinc-950', textClass: 'text-amber-300' },
];

export const CAR_COLOR_OPTIONS: readonly CarColorOption[] = [
  { name: 'Polar White', swatchClass: 'bg-slate-50', lightSwatch: true },
  { name: 'Silver', swatchClass: 'bg-slate-300' },
  { name: 'Grey', swatchClass: 'bg-slate-500' },
  { name: 'Black', swatchClass: 'bg-slate-900' },
  { name: 'Red', swatchClass: 'bg-red-700' },
  { name: 'Blue', swatchClass: 'bg-blue-700' },
  { name: 'Brown', swatchClass: 'bg-amber-900' },
  { name: 'Maroon', swatchClass: 'bg-red-950' },
  { name: 'Beige', swatchClass: 'bg-stone-300' },
  { name: 'Green', swatchClass: 'bg-green-700' },
  { name: 'Orange', swatchClass: 'bg-orange-700' },
  { name: 'Gold', swatchClass: 'bg-amber-600' },
];

export const CAR_MODELS_BY_BRAND: Record<string, readonly CarModelOption[]> = {
  'maruti suzuki': [
    {
      name: 'Swift',
      bodyType: 'hatchback',
      startYear: 2005,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'VDi', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'ZDi', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Baleno',
      bodyType: 'hatchback',
      startYear: 2015,
      variants: [
        { name: 'Sigma', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Zeta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Alpha', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Alpha AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Delta CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Wagon R',
      bodyType: 'hatchback',
      startYear: 1999,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'LXi CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Dzire',
      bodyType: 'sedan',
      startYear: 2008,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'VDi', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Brezza',
      bodyType: 'suv',
      startYear: 2016,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+ AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'VDi', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'ZDi+', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Ertiga',
      bodyType: 'muv',
      startYear: 2012,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'ZXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZXi+ AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VDi', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Alto 800',
      bodyType: 'hatchback',
      startYear: 2000,
      endYear: 2023,
      variants: [
        { name: 'STD', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'LXi CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Alto K10',
      bodyType: 'hatchback',
      startYear: 2010,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Ciaz',
      bodyType: 'sedan',
      startYear: 2014,
      variants: [
        { name: 'Sigma', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Alpha AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Fronx',
      bodyType: 'suv',
      startYear: 2023,
      variants: [
        { name: 'Sigma', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta Turbo AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Alpha Turbo AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Grand Vitara',
      bodyType: 'suv',
      startYear: 2022,
      variants: [
        { name: 'Sigma', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Alpha AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Alpha+ Strong Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
      ],
    },
    {
      name: 'XL6',
      bodyType: 'muv',
      startYear: 2019,
      variants: [
        { name: 'Zeta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'Alpha AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Alpha+ AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Ignis',
      bodyType: 'hatchback',
      startYear: 2017,
      variants: [
        { name: 'Sigma', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Delta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Zeta AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Alpha AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Celerio',
      bodyType: 'hatchback',
      startYear: 2014,
      variants: [
        { name: 'LXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZXi+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VXi CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Jimny',
      bodyType: 'suv',
      startYear: 2023,
      variants: [
        { name: 'Zeta 4x4', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Alpha 4x4', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Alpha 4x4 AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  hyundai: [
    {
      name: 'Creta',
      bodyType: 'suv',
      startYear: 2015,
      variants: [
        { name: 'E 1.5 Petrol', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'EX 1.5 Petrol', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S 1.5 Petrol', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX 1.5 Petrol', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX IVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'SX(O) Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'SX(O) Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'i20',
      bodyType: 'hatchback',
      startYear: 2008,
      variants: [
        { name: 'Magna', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz IVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Asta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Asta(O) IVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Asta Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Grand i10 Nios',
      bodyType: 'hatchback',
      startYear: 2019,
      variants: [
        { name: 'Era', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Magna', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Sportz CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'Asta', fuel: 'Petrol', transmission: 'Manual' },
      ],
    },
    {
      name: 'Grand i10',
      bodyType: 'hatchback',
      startYear: 2013,
      endYear: 2020,
      variants: [
        { name: 'Magna', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Asta', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sportz Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Venue',
      bodyType: 'suv',
      startYear: 2019,
      variants: [
        { name: 'E 1.2', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S 1.2', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S(O) Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'SX 1.5 Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'SX(O) Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Verna',
      bodyType: 'sedan',
      startYear: 2006,
      variants: [
        { name: 'EX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX IVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'SX(O) Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'SX(O) Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Exter',
      bodyType: 'suv',
      startYear: 2023,
      variants: [
        { name: 'EX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'SX CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Aura',
      bodyType: 'sedan',
      startYear: 2020,
      variants: [
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'SX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'SX+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Alcazar',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'Prestige', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Platinum', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Signature AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Santro Xing',
      bodyType: 'hatchback',
      startYear: 2003,
      endYear: 2015,
      variants: [
        { name: 'GL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'GLS', fuel: 'Petrol', transmission: 'Manual' },
      ],
    },
  ],
  mahindra: [
    {
      name: 'XUV700',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'MX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'AX3', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'AX5 Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'AX7 Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'AX7L AWD AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Scorpio-N',
      bodyType: 'suv',
      startYear: 2022,
      variants: [
        { name: 'Z2', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Z4 Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Z6 Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Z8 Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Z8L 4XPLOR AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Scorpio Classic',
      bodyType: 'suv',
      startYear: 2002,
      variants: [
        { name: 'S', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'S5', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'S11', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Thar',
      bodyType: 'suv',
      startYear: 2010,
      variants: [
        { name: 'AX Opt 4WD', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'LX RWD Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'LX 4WD Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'LX 4WD Petrol AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Thar Roxx',
      bodyType: 'suv',
      startYear: 2024,
      variants: [
        { name: 'MX1', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'MX3 Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'AX5L 4WD AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'AX7L 4WD AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'XUV300',
      bodyType: 'suv',
      startYear: 2019,
      endYear: 2024,
      variants: [
        { name: 'W4', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'W6', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'W8', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'W8(O) AMT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'XUV 3XO',
      bodyType: 'suv',
      startYear: 2024,
      variants: [
        { name: 'MX1', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'MX3 Pro AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'AX5', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'AX7L Turbo AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Bolero',
      bodyType: 'suv',
      startYear: 2000,
      variants: [
        { name: 'B4', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'B6', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'B6(O)', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'XUV500',
      bodyType: 'suv',
      startYear: 2011,
      endYear: 2021,
      variants: [
        { name: 'W5', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'W7', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'W9', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'W11(O) AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  tata: [
    {
      name: 'Nexon',
      bodyType: 'suv',
      startYear: 2017,
      variants: [
        { name: 'Smart', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Pure', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Creative', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Creative+ DCA', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Fearless+ Diesel AMT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'XZ+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XZA+ Diesel', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Nexon EV',
      bodyType: 'suv',
      startYear: 2020,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Creative+ MR', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Fearless+ LR', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Empowered+ LR', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Punch',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'Pure', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Adventure', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Adventure CNG', fuel: 'CNG', transmission: 'Manual' },
        { name: 'Accomplished', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Creative AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Altroz',
      bodyType: 'hatchback',
      startYear: 2020,
      variants: [
        { name: 'XE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XM+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XZ', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XZ+ DCA', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'XZ CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Tiago',
      bodyType: 'hatchback',
      startYear: 2016,
      variants: [
        { name: 'XE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XZ+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XZA+ AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'XT CNG', fuel: 'CNG', transmission: 'Manual' },
      ],
    },
    {
      name: 'Harrier',
      bodyType: 'suv',
      startYear: 2019,
      variants: [
        { name: 'Smart', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Pure+', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Adventure+ AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Fearless+ Dark AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'XZA+ Dark', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Safari',
      bodyType: 'suv',
      startYear: 1998,
      variants: [
        { name: 'Smart', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Pure+', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Accomplished+ AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'XZ+', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Curvv',
      bodyType: 'suv',
      startYear: 2024,
      variants: [
        { name: 'Smart', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Creative+ S DCA', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Accomplished+ A Diesel DCA', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  honda: [
    {
      name: 'City',
      bodyType: 'sedan',
      startYear: 1998,
      variants: [
        { name: 'SV', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'V', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'V CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZX CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'ZX e:HEV Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
        { name: 'VX Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Amaze',
      bodyType: 'sedan',
      startYear: 2013,
      variants: [
        { name: 'E', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VX Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Elevate',
      bodyType: 'suv',
      startYear: 2023,
      variants: [
        { name: 'SV', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'V', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZX CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Jazz',
      bodyType: 'hatchback',
      startYear: 2009,
      endYear: 2023,
      variants: [
        { name: 'V', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'ZX CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'WR-V',
      bodyType: 'suv',
      startYear: 2017,
      endYear: 2023,
      variants: [
        { name: 'SV', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX Petrol', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'VX Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  toyota: [
    {
      name: 'Innova Crysta',
      bodyType: 'muv',
      startYear: 2016,
      variants: [
        { name: 'GX', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'VX', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'ZX', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'ZX AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Innova Hycross',
      bodyType: 'muv',
      startYear: 2022,
      variants: [
        { name: 'GX', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'VX Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
        { name: 'ZX(O) Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Fortuner',
      bodyType: 'suv',
      startYear: 2009,
      variants: [
        { name: '4x2 MT', fuel: 'Diesel', transmission: 'Manual' },
        { name: '4x2 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Legender 4x2 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Legender 4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Urban Cruiser Hyryder',
      bodyType: 'suv',
      startYear: 2022,
      variants: [
        { name: 'E', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'G Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
        { name: 'V Hybrid', fuel: 'Hybrid', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Glanza',
      bodyType: 'hatchback',
      startYear: 2019,
      variants: [
        { name: 'E', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'S', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'G AMT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'V AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Etios',
      bodyType: 'sedan',
      startYear: 2010,
      endYear: 2020,
      variants: [
        { name: 'G', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'V', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'GD Diesel', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'VD Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  renault: [
    {
      name: 'Kwid',
      bodyType: 'hatchback',
      startYear: 2015,
      variants: [
        { name: 'RXE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Climber AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Triber',
      bodyType: 'muv',
      startYear: 2019,
      variants: [
        { name: 'RXE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXZ AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Kiger',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'RXE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXZ Turbo CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Duster',
      bodyType: 'suv',
      startYear: 2012,
      endYear: 2022,
      variants: [
        { name: 'RXE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'RXS', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'RXZ 110PS', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'RXZ AWD', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  ford: [
    {
      name: 'EcoSport',
      bodyType: 'suv',
      startYear: 2013,
      endYear: 2022,
      variants: [
        { name: 'Ambiente', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Trend', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Titanium', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Titanium+ AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Titanium Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Endeavour',
      bodyType: 'suv',
      startYear: 2003,
      endYear: 2021,
      variants: [
        { name: 'Titanium 4x2 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Titanium+ 4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Sport 4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Figo',
      bodyType: 'hatchback',
      startYear: 2010,
      endYear: 2021,
      variants: [
        { name: 'Ambiente', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Titanium', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Titanium Blu Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Freestyle',
      bodyType: 'hatchback',
      startYear: 2018,
      endYear: 2021,
      variants: [
        { name: 'Trend', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Titanium+', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  volkswagen: [
    {
      name: 'Polo',
      bodyType: 'hatchback',
      startYear: 2010,
      endYear: 2022,
      variants: [
        { name: 'Trendline', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Comfortline', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Highline Plus', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'GT TSI', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Taigun',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'Comfortline 1.0 TSI', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Highline 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Topline 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'GT Plus 1.5 TSI DSG', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Virtus',
      bodyType: 'sedan',
      startYear: 2022,
      variants: [
        { name: 'Comfortline 1.0 TSI', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Highline 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Topline 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'GT Plus 1.5 TSI DSG', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Vento',
      bodyType: 'sedan',
      startYear: 2010,
      endYear: 2022,
      variants: [
        { name: 'Comfortline', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Highline', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Highline Plus AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  kia: [
    {
      name: 'Seltos',
      bodyType: 'suv',
      startYear: 2019,
      variants: [
        { name: 'HTE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'HTK+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'HTX IVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'HTX Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'GTX+ Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Sonet',
      bodyType: 'suv',
      startYear: 2020,
      variants: [
        { name: 'HTE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'HTK+', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'HTX Diesel AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'GTX+ Turbo DCT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Carens',
      bodyType: 'muv',
      startYear: 2022,
      variants: [
        { name: 'Premium', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Prestige+', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Luxury Plus AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  skoda: [
    {
      name: 'Kushaq',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'Active 1.0 TSI', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Ambition 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Style 1.5 TSI DSG', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Monte Carlo 1.5 TSI DSG', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Slavia',
      bodyType: 'sedan',
      startYear: 2022,
      variants: [
        { name: 'Active 1.0 TSI', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Ambition 1.0 TSI AT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Style 1.5 TSI DSG', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Rapid',
      bodyType: 'sedan',
      startYear: 2011,
      endYear: 2021,
      variants: [
        { name: 'Rider', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Ambition', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Style AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Octavia',
      bodyType: 'sedan',
      startYear: 2001,
      variants: [
        { name: 'Style 2.0 TSI', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'L&K 2.0 TSI', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  chevrolet: [
    {
      name: 'Beat',
      bodyType: 'hatchback',
      startYear: 2010,
      endYear: 2017,
      variants: [
        { name: 'LS', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'LT', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'LT Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Cruze',
      bodyType: 'sedan',
      startYear: 2009,
      endYear: 2017,
      variants: [
        { name: 'LT', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'LTZ AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Spark',
      bodyType: 'hatchback',
      startYear: 2007,
      endYear: 2016,
      variants: [
        { name: 'LS', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'LT', fuel: 'Petrol', transmission: 'Manual' },
      ],
    },
  ],
  'mercedes-benz': [
    {
      name: 'C-Class',
      bodyType: 'sedan',
      startYear: 2001,
      variants: [
        { name: 'C200 Progressive', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'C220d Progressive', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'C300d AMG Line', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'E-Class',
      bodyType: 'sedan',
      startYear: 1995,
      variants: [
        { name: 'E200 Exclusive', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'E220d Exclusive', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'E350d AMG Line', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'GLA',
      bodyType: 'suv',
      startYear: 2014,
      variants: [
        { name: '200 Progressive', fuel: 'Petrol', transmission: 'Automatic' },
        { name: '220d 4MATIC AMG Line', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'GLC',
      bodyType: 'suv',
      startYear: 2016,
      variants: [
        { name: '300 4MATIC', fuel: 'Petrol', transmission: 'Automatic' },
        { name: '220d 4MATIC', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'GLE',
      bodyType: 'suv',
      startYear: 2015,
      variants: [
        { name: '300d 4MATIC', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '450 4MATIC', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'ML 250',
      bodyType: 'suv',
      startYear: 2012,
      endYear: 2016,
      variants: [
        { name: 'CDI 4MATIC', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  nissan: [
    {
      name: 'Magnite',
      bodyType: 'suv',
      startYear: 2020,
      variants: [
        { name: 'XE', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XV', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XV Turbo CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Micra',
      bodyType: 'hatchback',
      startYear: 2010,
      endYear: 2020,
      variants: [
        { name: 'XL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XV CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Sunny',
      bodyType: 'sedan',
      startYear: 2011,
      endYear: 2020,
      variants: [
        { name: 'XL', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'XV Diesel', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  mg: [
    {
      name: 'Hector',
      bodyType: 'suv',
      startYear: 2019,
      variants: [
        { name: 'Style', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Super', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Smart', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Sharp Pro CVT', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Savvy Pro CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Astor',
      bodyType: 'suv',
      startYear: 2021,
      variants: [
        { name: 'Sprint', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Shine', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Sharp Pro CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'ZS EV',
      bodyType: 'suv',
      startYear: 2020,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Executive', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Excite Pro', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Essence', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Comet EV',
      bodyType: 'hatchback',
      startYear: 2023,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Executive', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Excite', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Exclusive', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Windsor EV',
      bodyType: 'suv',
      startYear: 2024,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Excite', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Exclusive', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Essence', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
  ],
  bmw: [
    {
      name: '3 Series',
      bodyType: 'sedan',
      startYear: 2005,
      variants: [
        { name: '320d Luxury Line', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '330Li M Sport', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'M340i xDrive', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: '5 Series',
      bodyType: 'sedan',
      startYear: 2005,
      variants: [
        { name: '520d Luxury Line', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '530i M Sport', fuel: 'Petrol', transmission: 'Automatic' },
        { name: '530Li M Sport', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'X1',
      bodyType: 'suv',
      startYear: 2010,
      variants: [
        { name: 'sDrive18i xLine', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'sDrive18d M Sport', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'X3',
      bodyType: 'suv',
      startYear: 2011,
      variants: [
        { name: 'xDrive20d xLine', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'xDrive30i M Sport', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'X5',
      bodyType: 'suv',
      startYear: 2007,
      variants: [
        { name: 'xDrive30d M Sport', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'xDrive40i M Sport', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  audi: [
    {
      name: 'A4',
      bodyType: 'sedan',
      startYear: 2008,
      variants: [
        { name: 'Premium', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Premium Plus', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Technology', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'A6',
      bodyType: 'sedan',
      startYear: 2007,
      variants: [
        { name: '45 TFSI Premium Plus', fuel: 'Petrol', transmission: 'Automatic' },
        { name: '45 TFSI Technology', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Q3',
      bodyType: 'suv',
      startYear: 2012,
      variants: [
        { name: 'Premium Plus', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Technology', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Q5',
      bodyType: 'suv',
      startYear: 2009,
      variants: [
        { name: 'Premium Plus', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Technology', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Q7',
      bodyType: 'suv',
      startYear: 2007,
      variants: [
        { name: 'Premium Plus', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Technology', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  jeep: [
    {
      name: 'Compass',
      bodyType: 'suv',
      startYear: 2017,
      variants: [
        { name: 'Sport', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Longitude', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Limited(O) AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: 'Model S 4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Meridian',
      bodyType: 'suv',
      startYear: 2022,
      variants: [
        { name: 'Limited(O)', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Overland 4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Wrangler',
      bodyType: 'suv',
      startYear: 2016,
      variants: [
        { name: 'Unlimited', fuel: 'Petrol', transmission: 'Automatic' },
        { name: 'Rubicon', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  datsun: [
    {
      name: 'GO',
      bodyType: 'hatchback',
      startYear: 2014,
      endYear: 2022,
      variants: [
        { name: 'A', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'T', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'T(O) CVT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'redi-GO',
      bodyType: 'hatchback',
      startYear: 2016,
      endYear: 2022,
      variants: [
        { name: 'A', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'T(O)', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'T(O) AMT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  fiat: [
    {
      name: 'Punto Evo',
      bodyType: 'hatchback',
      startYear: 2009,
      endYear: 2019,
      variants: [
        { name: 'Active', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Emotion Multijet', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
    {
      name: 'Linea',
      bodyType: 'sedan',
      startYear: 2009,
      endYear: 2019,
      variants: [
        { name: 'Dynamic', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Emotion T-Jet', fuel: 'Petrol', transmission: 'Manual' },
      ],
    },
  ],
  volvo: [
    {
      name: 'XC40',
      bodyType: 'suv',
      startYear: 2018,
      variants: [
        { name: 'B4 Ultimate', fuel: 'Hybrid', transmission: 'Automatic' },
        { name: 'Recharge Electric', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'XC60',
      bodyType: 'suv',
      startYear: 2011,
      variants: [
        { name: 'B5 Ultimate', fuel: 'Hybrid', transmission: 'Automatic' },
      ],
    },
    {
      name: 'XC90',
      bodyType: 'suv',
      startYear: 2007,
      variants: [
        { name: 'B6 Ultimate', fuel: 'Hybrid', transmission: 'Automatic' },
      ],
    },
  ],
  'land rover': [
    {
      name: 'Defender',
      bodyType: 'suv',
      startYear: 2020,
      variants: [
        { name: '110 SE', fuel: 'Petrol', transmission: 'Automatic' },
        { name: '110 HSE', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '110 X-Dynamic HSE', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Range Rover Evoque',
      bodyType: 'suv',
      startYear: 2011,
      variants: [
        { name: 'Dynamic SE', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Range Rover Velar',
      bodyType: 'suv',
      startYear: 2018,
      variants: [
        { name: 'Dynamic HSE', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Discovery Sport',
      bodyType: 'suv',
      startYear: 2015,
      variants: [
        { name: 'Dynamic SE', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  citroen: [
    {
      name: 'C3',
      bodyType: 'hatchback',
      startYear: 2022,
      variants: [
        { name: 'Live', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Feel', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Shine Turbo', fuel: 'Petrol', transmission: 'Manual' },
      ],
    },
    {
      name: 'C3 Aircross',
      bodyType: 'suv',
      startYear: 2023,
      variants: [
        { name: 'You', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Plus', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Max AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Basalt',
      bodyType: 'suv',
      startYear: 2024,
      variants: [
        { name: 'Plus', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Max Turbo AT', fuel: 'Petrol', transmission: 'Automatic' },
      ],
    },
  ],
  byd: [
    {
      name: 'Atto 3',
      bodyType: 'suv',
      startYear: 2022,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Dynamic', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Premium', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Superior', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Seal',
      bodyType: 'sedan',
      startYear: 2024,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Dynamic', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Premium', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Performance AWD', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'eMAX 7',
      bodyType: 'muv',
      startYear: 2024,
      defaultFuel: 'Electric',
      variants: [
        { name: 'Premium 6-Seater', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Superior 7-Seater', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
  ],
  tesla: [
    {
      name: 'Model 3',
      bodyType: 'sedan',
      startYear: 2017,
      defaultFuel: 'Electric',
      variants: [
        { name: 'RWD', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Long Range AWD', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Performance', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
    {
      name: 'Model Y',
      bodyType: 'suv',
      startYear: 2020,
      defaultFuel: 'Electric',
      variants: [
        { name: 'RWD', fuel: 'Electric', transmission: 'Automatic' },
        { name: 'Long Range AWD', fuel: 'Electric', transmission: 'Automatic' },
      ],
    },
  ],
  isuzu: [
    {
      name: 'D-Max V-Cross',
      bodyType: 'pickup',
      startYear: 2016,
      variants: [
        { name: 'Z 4WD MT', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Z Prestige 4WD AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
    {
      name: 'MU-X',
      bodyType: 'suv',
      startYear: 2017,
      variants: [
        { name: '4x2 AT', fuel: 'Diesel', transmission: 'Automatic' },
        { name: '4x4 AT', fuel: 'Diesel', transmission: 'Automatic' },
      ],
    },
  ],
  'force motors': [
    {
      name: 'Gurkha',
      bodyType: 'suv',
      startYear: 2008,
      variants: [
        { name: '3-Door 4x4', fuel: 'Diesel', transmission: 'Manual' },
        { name: '5-Door 4x4', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  'hindustan motors': [
    {
      name: 'Ambassador',
      bodyType: 'sedan',
      startYear: 1958,
      endYear: 2014,
      variants: [
        { name: 'Classic', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'Grand', fuel: 'Diesel', transmission: 'Manual' },
        { name: 'Avigo', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
  'mahindra-renault': [
    {
      name: 'Logan',
      bodyType: 'sedan',
      startYear: 2007,
      endYear: 2011,
      variants: [
        { name: 'GLX 1.4', fuel: 'Petrol', transmission: 'Manual' },
        { name: 'DLX 1.5 dCi', fuel: 'Diesel', transmission: 'Manual' },
      ],
    },
  ],
};

export function findBrandByName(brandName: string): CarBrandItem | null {
  const needle = brandName.trim().toLowerCase();
  if (!needle) return null;
  return CAR_BRANDS.find((b) => b.name.toLowerCase() === needle) ?? null;
}

export function filterCarBrands(
  query: string,
  showAll: boolean
): readonly CarBrandItem[] {
  const q = query.trim().toLowerCase();
  if (q) {
    return CAR_BRANDS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) || b.monogram.toLowerCase().includes(q)
    );
  }
  if (showAll) return CAR_BRANDS;
  return CAR_BRANDS.filter((b) => b.popular);
}

export function getManufacturingYears(
  minYear = 1995,
  maxYear = new Date().getFullYear()
): number[] {
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return years;
}

export function getModelsForBrandAndYear(
  brandName: string,
  year: number | null,
  includeAllYears = false
): {
  models: readonly CarModelOption[];
  totalBrandModels: number;
  filteredByYear: boolean;
} {
  const key = brandName.trim().toLowerCase();
  const allModels = CAR_MODELS_BY_BRAND[key] ?? [];
  if (!year || !Number.isFinite(year) || includeAllYears) {
    return {
      models: allModels,
      totalBrandModels: allModels.length,
      filteredByYear: false,
    };
  }

  const matched = allModels.filter(
    (m) => year >= m.startYear && (m.endYear === undefined || year <= m.endYear)
  );
  return {
    models: matched,
    totalBrandModels: allModels.length,
    filteredByYear: true,
  };
}

export function getVariantsForModel(
  brandName: string,
  modelName: string
): readonly CarVariantOption[] {
  const key = brandName.trim().toLowerCase();
  const modelNeedle = modelName.trim().toLowerCase();
  const allModels = CAR_MODELS_BY_BRAND[key] ?? [];
  const found = allModels.find((m) => m.name.toLowerCase() === modelNeedle);
  return found?.variants ?? [];
}
