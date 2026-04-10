export function getServiceOptions(service) {
  return service?.service_options?.length
    ? service.service_options
    : service?.levels?.length
      ? service.levels
      : []
}

export function getPrimaryServiceOption(service) {
  return getServiceOptions(service)[0] ?? null
}

export function getServicePrice(service) {
  return service?.price ?? getPrimaryServiceOption(service)?.price ?? 0
}

export function getServiceDuration(service) {
  return service?.duration
    ?? getPrimaryServiceOption(service)?.duration
    ?? getPrimaryServiceOption(service)?.duration_min
    ?? 0
}

export function normalizeService(service) {
  return {
    ...service,
    has_levels: service?.has_levels ?? Boolean(service?.service_options?.length),
    price: getServicePrice(service),
    duration: getServiceDuration(service),
    image_url: service?.image_url ?? service?.image,
  }
}

export function formatPrice(price, currency) {
  return `${Number(price ?? 0).toLocaleString()} ${currency}`
}

export function getCapacityInfo(service, levelOption) {
  if (levelOption) {
    return {
      capacity_group: levelOption.capacity_group,
      capacity: levelOption.capacity,
    }
  }

  const categoryCapacity = {
    Маникюр: { capacity_group: 'nail', capacity: 1 },
    Педикюр: { capacity_group: 'nail', capacity: 1 },
    Ресницы: { capacity_group: 'lash', capacity: 1 },
    Брови: { capacity_group: 'lash', capacity: 1 },
    Депиляция: { capacity_group: 'depil', capacity: 1 },
    Перманент: { capacity_group: 'permanent', capacity: 1 },
    Подология: { capacity_group: 'podology', capacity: 1 },
    Волосы: { capacity_group: 'hair', capacity: 1 },
    Макияж: { capacity_group: 'makeup', capacity: 1 },
  }

  return categoryCapacity[service?.category] ?? { capacity_group: 'default', capacity: 1 }
}
