'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  Users, 
  CreditCard, 
  AlertCircle, 
  CheckCircle, 
  XCircle,
  Loader2,
  Search,
  Pause,
  Play,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface Stats {
  organisations: {
    total: number;
    actives: number;
    suspendues: number;
    expirees: number;
  };
  membres: { total: number };
  utilisateurs: { total: number };
  paiements: { enAttente: number };
  revenu: { mensuelEstime: number };
}

interface Organisation {
  id: string;
  nom: string;
  slug: string;
  email: string;
  statutAbonnement: string;
  dateCreation: string;
  dateExpirationAbonnement: string | null;
  planFacturation: {
    id: string;
    nom: string;
    type: string;
    prixMensuel: number;
  } | null;
  _count: {
    membres: number;
    utilisateurs: number;
  };
}

export default function OrganisationsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('TOUS');

  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard');
      return;
    }
    fetchStats();
    fetchOrganisations();
  }, [user, filtreStatut]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (error) {
      console.error('Erreur stats:', error);
    }
  };

  const fetchOrganisations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/organisations', {
        params: {
          statut: filtreStatut,
          recherche: recherche || undefined,
          limit: 50,
        },
      });
      setOrganisations(res.data.organisations);
    } catch (error) {
      console.error('Erreur organisations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspendre = async (id: string, nom: string) => {
    const motif = prompt(`Motif de suspension de "${nom}" (optionnel) :`);
    if (motif === null) return; // Annulé

    try {
      await api.patch(`/admin/organisations/${id}/suspendre`, { motif });
      alert(`Organisation "${nom}" suspendue`);
      fetchOrganisations();
      fetchStats();
    } catch (error: any) {
      alert('Erreur: ' + (error.response?.data?.message || 'Erreur inconnue'));
    }
  };

  const handleReactiver = async (id: string, nom: string) => {
    const joursStr = prompt(`Combien de jours offrir à "${nom}" ?`, '30');
    if (joursStr === null) return;
    const jours = parseInt(joursStr) || 30;

    try {
      await api.patch(`/admin/organisations/${id}/reactiver`, { joursOfferts: jours });
      alert(`Organisation "${nom}" réactivée pour ${jours} jours`);
      fetchOrganisations();
      fetchStats();
    } catch (error: any) {
      alert('Erreur: ' + (error.response?.data?.message || 'Erreur inconnue'));
    }
  };

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case 'ACTIF':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3" />
            Actif
          </span>
        );
      case 'SUSPENDU':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="h-3 w-3" />
            Suspendu
          </span>
        );
      case 'EXPIRE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <AlertCircle className="h-3 w-3" />
            Expiré
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {statut}
          </span>
        );
    }
  };

  if (user?.role !== 'SUPER_ADMIN') {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">Accès réservé aux super administrateurs</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Administration de la plateforme</h1>
        <p className="text-gray-600">Vue globale de toutes les organisations inscrites</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Building2 className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.organisations.total}</div>
                <div className="text-sm text-gray-600">Organisations</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.membres.total}</div>
                <div className="text-sm text-gray-600">Membres totaux</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <CreditCard className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.paiements.enAttente}</div>
                <div className="text-sm text-gray-600">Paiements en attente</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <CreditCard className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {stats.revenu.mensuelEstime.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">XOF / mois estimé</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOrganisations()}
              placeholder="Rechercher par nom, slug ou email..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filtreStatut}
            onChange={(e) => setFiltreStatut(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="TOUS">Tous les statuts</option>
            <option value="ACTIF">Actifs</option>
            <option value="EXPIRE">Expirés</option>
            <option value="SUSPENDU">Suspendus</option>
          </select>
        </div>
      </div>

      {/* Liste des organisations */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : organisations.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-12 text-center">
          <p className="text-gray-600">Aucune organisation trouvée</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organisation</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Membres</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiration</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {organisations.map((org) => (
                <tr key={org.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{org.nom}</div>
                    <div className="text-sm text-gray-500">@{org.slug}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {org.planFacturation?.nom || 'N/A'}
                    </div>
                    {org.planFacturation && (
                      <div className="text-xs text-gray-500">
                        {org.planFacturation.prixMensuel.toLocaleString()} XOF/mois
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatutBadge(org.statutAbonnement)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {org._count.membres} membres
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {org.dateExpirationAbonnement
                      ? new Date(org.dateExpirationAbonnement).toLocaleDateString('fr-FR')
                      : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      {org.statutAbonnement === 'SUSPENDU' ? (
                        <button
                          onClick={() => handleReactiver(org.id, org.nom)}
                          className="flex items-center gap-1 px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition"
                        >
                          <Play className="h-3 w-3" />
                          Réactiver
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSuspendre(org.id, org.nom)}
                          className="flex items-center gap-1 px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition"
                        >
                          <Pause className="h-3 w-3" />
                          Suspendre
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}