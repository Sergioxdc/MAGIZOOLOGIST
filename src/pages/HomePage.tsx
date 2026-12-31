import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Backpack,
  Compass,
  FlaskConical,
  Map,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  BestiaryIcon,
  LanternIdleIcon,
  SanctuaryArchIcon,
} from '@/components/icons/MagizoologistIcons';
import { HeroScene } from '@/components/ui/HeroScene';
import { useAuthStore } from '@/state/useAuthStore';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { useInventoryStore } from '@/state/useInventoryStore';

const QUICK_ACCESS = [
  {
    to: '/santuario',
    title: 'Santuario',
    detail: 'Aloja tus criaturas en hábitats compatibles, gestiona la alimentación automática e incuba huevos especiales.',
    icon: SanctuaryArchIcon,
  },
  {
    to: '/criaturas',
    title: 'Colección y Bestiario',
    detail: 'Consulta tus ejemplares, filtra por rareza o favoritos, compara estadísticas y descubre especies.',
    icon: BestiaryIcon,
  },
  {
    to: '/exploracion',
    title: 'Exploración',
    detail: 'Recorre el Bosque de los Susurros, descubre zonas, sigue pistas y encuentra criaturas salvajes.',
    icon: Map,
  },
  {
    to: '/actividades',
    title: 'Actividades Idle',
    detail: 'Ejecuta tareas simultáneas en tus departamentos y acumula progreso sin conexión hasta 8 horas.',
    icon: LanternIdleIcon,
  },
  {
    to: '/expediciones',
    title: 'Expediciones',
    detail: 'Forma equipos de hasta 5 criaturas con sinergias naturales para afrontar desafíos y recompensas.',
    icon: Compass,
  },
  {
    to: '/inventario',
    title: 'Inventario y Procesamiento',
    detail: 'Gestiona tu moneda, materiales, consumibles y ejecuta recetas de procesamiento y fabricación.',
    icon: Backpack,
  },
  {
    to: '/investigacion',
    title: 'Investigación y Misiones',
    detail: 'Avanza en ramas de estudio, completa misiones semanales y reclama logros permanentes.',
    icon: FlaskConical,
  },
  {
    to: '/social',
    title: 'Social, Gremios y Mercado',
    detail: 'Añade amigos, visita santuarios, únete a un gremio, comercia y entra en mazmorras cooperativas.',
    icon: Users,
  },
  {
    to: '/equipamiento',
    title: 'Equipamiento',
    detail: 'Equipa indumentaria y herramientas exclusivas para tu magizoologista.',
    icon: Shield,
  },
];

export function HomePage() {
  const profile = useGameStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);
  const collectionCount = useCreaturesStore((state) => state.collection.length);
  const variocolorCount = useCreaturesStore(
    (state) => state.collection.filter((c) => c.isVariocolor).length
  );
  const currency = useInventoryStore((state) => state.currency ?? 0);

  return (
    <div>
      <HeroScene
        imageSrc={`${import.meta.env.BASE_URL}assets/sanctuary-backdrop.jpg`}
        imageAlt="Santuario mágico entre arcos de piedra y bosque crepuscular"
        eyebrow={profile.sanctuaryName}
        title={`Bienvenido, ${profile.displayName}`}
        description="Explora regiones misteriosas, descubre y cuida criaturas mágicas, desarrolla tu santuario y progresa incluso mientras estás desconectado."
        actions={
          <>
            <Link to="/santuario" className="btn-arcane">
              Entrar al Santuario
              <ArrowRight size={16} />
            </Link>
            <Link to="/exploracion" className="btn-ghost-arcane">
              Explorar el mundo
            </Link>
            {!user && (
              <Link to="/perfil" className="btn-ghost-arcane">
                Iniciar sesión
              </Link>
            )}
          </>
        }
      />

      <div className="sanctuary-stats-strip">
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Criaturas</span>
          <span className="sanctuary-stat-value">{collectionCount}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Variocolor</span>
          <span className="sanctuary-stat-value">{variocolorCount}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Monedas</span>
          <span className="sanctuary-stat-value">{currency}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Cuenta</span>
          <span className="sanctuary-stat-value" style={{ fontSize: 16 }}>
            {user ? 'En línea' : 'Local'}
          </span>
        </div>
      </div>

      <div className="section-heading-row">
        <h2 className="section-heading">Secciones del Santuario</h2>
        <span className="section-caption">
          <Sparkles size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
          Accede directamente a cada área del juego
        </span>
      </div>

      <div className="card-grid-3">
        {QUICK_ACCESS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="arcane-card"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div className="arcane-card-top">
                <span className="arcane-card-title">{item.title}</span>
                <Icon width={16} height={16} style={{ color: 'var(--accent-gold)' }} />
              </div>
              <p className="arcane-card-text">{item.detail}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
