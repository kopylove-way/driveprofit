// Типы транспортных средств
export const VEHICLE_TYPES = {
  CAR_MANUAL: 'car_manual',
  CAR_AUTO: 'car_auto',
  MOTO: 'moto',
}

// Весь парк
export const VEHICLES = [
  { id: 1, name: 'Kia Ceed',       type: VEHICLE_TYPES.CAR_MANUAL },
  { id: 2, name: 'Auris',          type: VEHICLE_TYPES.CAR_MANUAL },
  { id: 3, name: 'Yaris 868',      type: VEHICLE_TYPES.CAR_AUTO   },
  { id: 4, name: 'Yaris 256',      type: VEHICLE_TYPES.CAR_MANUAL },
  { id: 5, name: 'Yaris 347',      type: VEHICLE_TYPES.CAR_MANUAL },
  { id: 6, name: 'BMW',            type: VEHICLE_TYPES.CAR_AUTO   },
  { id: 7, name: 'CFMOTO 675NK',   type: VEHICLE_TYPES.MOTO       },
  { id: 8, name: 'CFMOTO Heritage',type: VEHICLE_TYPES.MOTO       },
  { id: 9, name: 'Honda 125',      type: VEHICLE_TYPES.MOTO       },
]

// Доступ по ролям: какие vehicle id видит каждый
export const ACCESS = {
  admin:  [1,2,3,4,5,6,7,8,9],  // Владимир
  roman:  [1,2,3,4,5,6,7,8,9],  // Роман
  andrei: [2,3,4,7,8,9],         // Андрей
}

// Типы занятий по типу ТС
export const LESSON_TYPES = {
  [VEHICLE_TYPES.CAR_MANUAL]: [
    { key: 'card',  label: 'Карточка'   },
    { key: 'extra', label: 'Доп. урок'  },
    { key: 'exam',  label: 'Экзамен'    },
  ],
  [VEHICLE_TYPES.CAR_AUTO]: [
    { key: 'card',  label: 'Карточка'   },
    { key: 'extra', label: 'Доп. урок'  },
    { key: 'exam',  label: 'Экзамен'    },
  ],
  [VEHICLE_TYPES.MOTO]: [
    { key: 'card',   label: 'Карточка'  },
    { key: 'extra',  label: 'Доп. урок' },
    { key: 'rental', label: 'Аренда'    },
  ],
}

// Дефолтные цены для подсказок (пользователь вводит своё)
export const DEFAULT_PRICES = {
  [VEHICLE_TYPES.CAR_MANUAL]: { card: 10, extra: 25, exam: 25 },
  [VEHICLE_TYPES.CAR_AUTO]:   { card: 10, extra: 30, exam: 25 },
  [VEHICLE_TYPES.MOTO]:       { card: 16, extra: 25, rental: null },
}

export function getVehicle(id) {
  return VEHICLES.find(v => v.id === Number(id))
}

export function getAccessibleVehicles(role) {
  const ids = ACCESS[role] || []
  return VEHICLES.filter(v => ids.includes(v.id))
}
