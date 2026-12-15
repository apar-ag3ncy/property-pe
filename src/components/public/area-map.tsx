'use client'

import { Fragment, useEffect, useEffectEvent, useRef, useState } from 'react'
import { ActionArrow } from '@/components/ui/action-arrow'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Maximize,
  Minus,
  Plus,
} from 'lucide-react'
import { PropertyLink } from './property-link'
import { photoProps, pinPhoto } from './photo-sizes'
import { Sheet } from '@/components/ui/sheet'
import Image, { getImageProps } from 'next/image'
import type { LatLngTuple, Map as LeafletMap } from 'leaflet'
import {
  cardRateLabel,
  locationLabel,
  propertyRatesPath,
  type HomeSummary,
} from '@/lib/presentation'
import 'leaflet/dist/leaflet.css'
import './area-map.css'

type Props = {
  properties: HomeSummary[]
  activeId?: string
  onSelect?: (id: string) => void
  className?: string
}
type Scene = { L: typeof import('leaflet'); map: LeafletMap }
type Pin = { point: LatLngTuple; home: HomeSummary; approximate: boolean }

// Area centres for the original catalogue. Never guess a street address.
const centres = new Map<string, LatLngTuple>([
  ['bandra west', [19.0576, 72.8297]],
  ['worli', [19.000633, 72.816812]],
  ['chembur', [19.051, 72.894]],
  ['powai', [19.1164, 72.9047]],
])

function pinFor(home: HomeSummary): Pin | null {
  const { latitude, longitude, city, locality } = home
  if (latitude != null && longitude != null)
    return {
      point: [latitude, longitude],
      home,
      approximate: home.coverUrl.startsWith('/homes/'),
    }
  const point =
    city.trim().toLowerCase() === 'mumbai' &&
    centres.get(locality.trim().toLowerCase())
  return point ? { point, home, approximate: true } : null
}

function animate() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function frame(map: LeafletMap, points: LatLngTuple[], transition = true) {
  if (!map.getSize().x || !map.getSize().y) return
  const options = {
    maxZoom: 14,
    paddingTopLeft: [48, 75] as [number, number],
    paddingBottomRight: [96, 151] as [number, number],
  }
  // Leaflet's CSS zoom drops a second command during its transition.
  // Flights can be interrupted, including a quick reset after locating.
  if (transition && animate())
    map.flyToBounds(points, { ...options, duration: 0.32 })
  else map.fitBounds(points, { ...options, animate: false })
}

export function AreaMap({
  properties,
  activeId,
  onSelect,
  className = '',
}: Props) {
  const [chosen, setChosen] = useState('')
  const [expanded, setExpanded] = useState(false)
  const pins = properties.map(pinFor).filter((p): p is Pin => !!p)
  const selected =
    pins.find((p) => p.home.id === (activeId ?? chosen)) ??
    (activeId ? undefined : pins[0])
  const home =
    selected?.home ?? properties.find((p) => p.id === activeId) ?? properties[0]
  const rootClass = 'area-map ' + className
  if (!pins.length) {
    const area = home && locationLabel(home)
    return (
      <div className={rootClass + ' area-map-empty'}>
        {area ? (
          <a
            href={
              'https://www.google.com/maps/search/?api=1&query=' +
              encodeURIComponent(area)
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Find {area} on Google Maps <ArrowUpRight size={16} />
          </a>
        ) : (
          'No locations to show'
        )}
      </div>
    )
  }
  function select(id: string) {
    setChosen(id)
    onSelect?.(id)
  }
  return (
    <section className={rootClass} aria-label="Property map">
      <MapView
        pins={pins}
        selected={selected}
        home={home}
        onSelect={select}
        onExpand={() => setExpanded(true)}
      />
      <Sheet title="Property map" open={expanded} onOpenChange={setExpanded}>
        {expanded && (
          <div className="area-map area-map-large">
            <MapView
              pins={pins}
              selected={selected}
              home={home}
              onSelect={select}
            />
          </div>
        )}
      </Sheet>
    </section>
  )
}

type MapContent = {
  selected?: Pin
  home: HomeSummary
  onSelect: (id: string) => void
}
function MapCard({
  selected,
  home,
  group,
  distance,
  onSelect,
}: MapContent & { group: Pin[]; distance?: string }) {
  const index = selected ? group.indexOf(selected) : -1
  const area = locationLabel(home)
  const destination =
    selected && !selected.approximate ? selected.point.join(',') : area
  const step = (direction: number) =>
    onSelect(group[(index + direction + group.length) % group.length].home.id)
  return (
    <div className="area-map-card">
      <a
        className="area-map-directions"
        href={
          'https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(destination)
        }
        target="_blank"
        rel="noopener noreferrer"
      >
        <MapPin size={20} aria-hidden />
        <span className="area-map-summary" aria-live="polite" aria-atomic="true">
          <Fragment key={destination}>
            <strong>{area}</strong>
            <span>
              {distance && distance + ' · '}
              {selected
                ? selected.approximate
                  ? 'Area centre'
                  : 'Property location'
                : 'Area search'}
            </span>
          </Fragment>
        </span>
        <span className="area-map-link">
          Open Maps <ArrowUpRight size={16} />
        </span>
      </a>
      <PropertyLink
        className="area-map-rates"
        href={propertyRatesPath(home.slug)}
        aria-label={home.title + ' · Explore Rates'}
      >
        {home.coverUrl && (
          <Image
            {...photoProps(home.coverUrl)}
            loading="lazy"
            fetchPriority="low"
            src={home.coverUrl}
            width={64}
            height={64}
            alt=""
          />
        )}
        <span className="area-map-summary" aria-live="polite" aria-atomic="true">
          <Fragment key={home.id}>
            <strong>{home.title}</strong>
            <span>
              {distance && distance + ' · '}
              {home.locality || home.city}
              {selected?.approximate && ' · Area centre'}
            </span>
            <span>{cardRateLabel(home)}</span>
          </Fragment>
        </span>
        <span className="area-map-link">
          Explore Rates <ActionArrow diagonal />
        </span>
      </PropertyLink>
      {selected && group.length > 1 && (
        <div className="area-map-group">
          <button
            type="button"
            aria-label="Previous property at this pin"
            onClick={() => step(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          {index + 1} of {group.length} nearby
          <button
            type="button"
            aria-label="Next property at this pin"
            onClick={() => step(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </div>
  )
}

function MapView({
  pins,
  selected,
  home,
  onSelect,
  onExpand,
}: MapContent & { pins: Pin[]; onExpand?: () => void }) {
  const container = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Scene>()
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')
  const [here, setHere] = useState<LatLngTuple>()
  const [locating, setLocating] = useState(false)
  const locationRequest = useRef({ id: 0 })
  // Combine nearby pins at the current zoom so every home is tappable.
  const [zoom, setZoom] = useState(0)
  const groups: Pin[][] = []
  if (scene) {
    for (const pin of pins) {
      const point = scene.map.project(pin.point, zoom)
      const group = groups.find(
        ([first]) =>
          point.distanceTo(scene.map.project(first.point, zoom)) < 58,
      )
      if (group) group.push(pin)
      else groups.push([pin])
    }
  }
  const activeGroup =
    groups.find((group) => selected && group.includes(selected)) ?? []
  const bounds = pins
    .map((pin) => String(pin.point))
    .sort()
    .join('|')
  const fitMap = useEffectEvent((map: LeafletMap) => {
    frame(
      map,
      pins.map((p) => p.point),
      false,
    )
  })

  useEffect(() => {
    const target = container.current
    if (!target) return
    const pendingLocation = locationRequest.current
    let map: LeafletMap | undefined
    let cancelled = false
    // On phones the map starts hidden. Defer Leaflet and tiles until opened.
    const visible = new ResizeObserver(() => {
      if (!target.clientWidth || !target.clientHeight) return
      visible.disconnect()
      import('leaflet')
        .then((L) => {
          if (cancelled) return
          if (!target.clientWidth) {
            visible.observe(target)
            return
          }
          map = L.map(target, {
            attributionControl: false,
            zoomControl: false,
            scrollWheelZoom: false,
            minZoom: 2,
            maxZoom: 19,
            zoomSnap: 0.25,
            zoomAnimation: animate(),
          })
          const tiles = L.tileLayer(
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
              maxZoom: 19,
              referrerPolicy: 'strict-origin-when-cross-origin',
            },
          )
          tiles.on('tileload', () => {
            setLoaded(true)
            setError(false)
          })
          tiles.on('load', () =>
            setError(
              !container.current?.querySelector('.leaflet-tile-loaded[src]'),
            ),
          )
          tiles.addTo(map)
          fitMap(map)
          setZoom(map.getZoom())
          map.on('zoomend', (event) => setZoom(event.target.getZoom()))
          setScene({ L, map })
        })
        .catch(() => setError(true))
    })
    visible.observe(target)
    return () => {
      cancelled = true
      pendingLocation.id++
      visible.disconnect()
      map?.remove()
    }
  }, [])

  useEffect(() => {
    if (!scene || !container.current) return
    const resize = () => {
      scene.map.invalidateSize({ pan: false })
      fitMap(scene.map)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [scene, bounds])

  // Follow the featured carousel, but let visitors zoom or locate themselves
  // without pulling the map back to the selected home.
  const [lat, lng] = selected?.point ?? []
  useEffect(() => {
    if (!scene || lat == null || lng == null || !scene.map.getSize().x) return
    scene.map.panInside([lat, lng], {
      paddingTopLeft: [40, 72],
      paddingBottomRight: [90, 145],
      animate: animate(),
    })
  }, [scene, lat, lng])

  useEffect(() => {
    if (!scene || !here) return
    const dot = scene.L.circleMarker(here, {
      radius: 9,
      color: 'white',
      weight: 4,
      fillColor: '#111',
      fillOpacity: 1,
    })
      .bindTooltip('Your location')
      .addTo(scene.map)
    return () => {
      dot.remove()
    }
  }, [scene, here])

  function locate() {
    if (!scene) return
    if (!navigator.geolocation)
      return setNotice('Location is unavailable in this browser.')
    const request = ++locationRequest.current.id
    setLocating(true)
    setNotice('Finding your location…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (locationRequest.current.id !== request) return
        const point: LatLngTuple = [coords.latitude, coords.longitude]
        setHere(point)
        scene.map.flyTo(point, 14, { animate: animate(), duration: 0.32 })
        setLocating(false)
        setNotice('')
      },
      () => {
        if (locationRequest.current.id !== request) return
        setNotice('Couldn’t locate you. Allow location access and try again.')
        setLocating(false)
      },
      { timeout: 10000, maximumAge: 30000 },
    )
  }

  return (
    <>
      <div
        className="area-map-surface"
        ref={container}
        aria-label="Interactive map"
      />
      {!loaded && !error && (
        <div className="area-map-loading" role="status">
          <LoaderCircle size={16} aria-hidden /> Loading map
        </div>
      )}
      {onExpand && !notice && !error && selected && (
        <button
          type="button"
          className="area-map-expand"
          aria-label="Expand map"
          aria-haspopup="dialog"
          onClick={onExpand}
        >
          <Expand size={17} /> Expand
        </button>
      )}
      {scene &&
        groups.map((group) => (
          <MapMarker
            key={group[0].home.id}
            scene={scene}
            pin={selected && group === activeGroup ? selected : group[0]}
            count={group.length}
            active={group === activeGroup}
            onSelect={onSelect}
          />
        ))}
      {scene && (
        <div className="area-map-controls">
          <button
            type="button"
            aria-label="Use my location"
            disabled={locating}
            onClick={locate}
          >
            {locating ? <LoaderCircle /> : <LocateFixed />}
          </button>
          <button
            type="button"
            aria-label="Show all properties"
            onClick={() => {
              locationRequest.current.id++
              setLocating(false)
              setNotice('')
              frame(
                scene.map,
                pins.map((p) => p.point),
              )
            }}
          >
            <Maximize />
          </button>
          <div>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= scene.map.getMaxZoom()}
              onClick={() => scene.map.zoomIn()}
            >
              <Plus />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= scene.map.getMinZoom()}
              onClick={() => scene.map.zoomOut()}
            >
              <Minus />
            </button>
          </div>
        </div>
      )}
      {notice ? (
        <button
          type="button"
          className="area-map-note"
          aria-live="polite"
          onClick={() => setNotice('')}
        >
          {notice}
        </button>
      ) : error || !selected ? (
        <a
          className="area-map-note"
          href={
            'https://www.google.com/maps/search/?api=1&query=' +
            (selected
              ? selected.point.join(',')
              : encodeURIComponent(locationLabel(home)))
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          {error ? 'Map unavailable' : 'No pin for this property'} · Open Google
          Maps ↗
        </a>
      ) : null}
      <MapCard
        selected={selected}
        home={home}
        group={activeGroup}
        distance={
          scene && here && selected
            ? '~' +
              (scene.map.distance(here, selected.point) / 1000).toFixed(1) +
              ' km'
            : undefined
        }
        onSelect={onSelect}
      />
      <a
        className="area-map-credit"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </>
  )
}

function MapMarker({
  scene,
  pin,
  count,
  active,
  onSelect,
}: {
  scene: Scene
  pin: Pin
  count: number
  active: boolean
  onSelect: (id: string) => void
}) {
  const {
    home,
    point: [lat, lng],
  } = pin
  const marker = useRef<import('leaflet').Marker | null>(null)
  const select = useRef(onSelect)
  useEffect(() => {
    select.current = onSelect
  }, [onSelect])
  useEffect(() => {
    const { L, map } = scene
    const content = document.createElement('span')
    content.className = 'area-map-photo'
    if (home.coverUrl) {
      const img = document.createElement('img')
      img.fetchPriority = 'low'
      img.decoding = 'async'
      // Leaflet creates native image nodes outside the React tree.
      img.src = home.coverUrl.startsWith('/homes/')
        ? getImageProps({ src: home.coverUrl, alt: '', width: 48, height: 48 }).props.src
        : pinPhoto(home.coverUrl)
      img.alt = ''
      content.append(img)
    } else content.textContent = home.title.slice(0, 1)
    if (count > 1) {
      const label = document.createElement('b')
      label.textContent = String(count)
      content.append(label)
    }
    const title = [home.title, locationLabel(home), cardRateLabel(home)].join(
      ' · ',
    )
    const current = L.marker([lat, lng], {
      title,
      icon: L.divIcon({
        className: 'area-map-marker',
        html: content,
        iconSize: [50, 50],
        iconAnchor: [25, 55],
      }),
    }).addTo(map)
    const element = current.getElement()
    element?.setAttribute('aria-label', title)
    const choose = () => select.current(home.id)
    current.on('click', choose)
    current.on('keydown', (event) => {
      if (
        event.originalEvent.key === 'Enter' ||
        event.originalEvent.key === ' '
      ) {
        L.DomEvent.stop(event.originalEvent)
        choose()
      }
    })
    marker.current = current
    return () => {
      current.remove()
    }
  }, [scene, home, count, lat, lng])

  useEffect(() => {
    const current = marker.current
    current?.setZIndexOffset(active ? 1000 : 0)
    current?.getElement()?.setAttribute('aria-pressed', String(active))
  }, [active, scene, home, count, lat, lng])
  return null
}
