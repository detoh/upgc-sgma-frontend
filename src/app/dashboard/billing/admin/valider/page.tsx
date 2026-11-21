'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, XCircle, Clock, Loader2, CreditCard } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface PaiementEnAttente {
  id: string;
  reference: string;
  montant: number;
  modePaiement: string;
  statut: string;
  periode: string;
  dateCreation: string;
  organisation: {
    id: string;
    nom: string;
    slug: string;
  };
  plan: {
    id: string;
    nom: string;
    type: string;
  } | null;
  metadata?: any;
}

export default function ValiderPaiementsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [paiements, setPaiements] = useState<PaiementEnAttente[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard');
      return;
    }
    fetchPaiements();
  }, [user]);

  const fetchPaiements = async () => {
    try {
      const res = await api.get('/billing/paiements-en-attente');
      setPaiements(res.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValider = async (paiementId: string, approuve: boolean) => {
    const action = approuve ? 'valider' : 'rejeter';
    const message = approuve
      ? 'Voulez-vous vraiment valider ce paiement et activer l\'abonnement ?'
      : 'Voulez-vous vraiment rejeter ce paiement ?';

    if (!confirm(message)) return;

    let motifRejet = '';
    if (!approuve) {
      motifRejet = prompt('Motif du rejet (optionnel) :') || '';
    }

    let referenceExterne = '';
    if (approuve) {
      referenceExterne = prompt('Référence externe (ex: n° reçu, ID transaction) :') || '';
    }

    setProcessingId(paiementId);
    try {
      await api.patch(`/billing/paiements/${paiementId}/valider`, {
        approuve,
        motifRejet: motifRejet || undefined,
        referenceExterne: referenceExterne || undefined,
      });

      alert(`Paiement ${approuve ? 'validé' : 'rejeté'} avec succès`);
      
      // Rafraîchir la liste
      fetchPaiements();
    } catch (error: any) {
      alert('Erreur: ' + (error.response?.data?.message || 'Erreur inconnue'));
    } finally {
      setProcessingId(null);
    }
  };

  const getModePaiementLabel = (mode: string, metadata: any) => {
    switch (mode) {
      case 'CASH':
        return `💵 Espèces${metadata?.reference ? ` (Reçu: ${metadata.reference})` : ''}`;
      case 'CINETPAY':
        return `📱 Mobile Money${metadata?.numeroTelephone ? ` (${metadata.numeroTelephone})` : ''}`;
      case 'VIREMENT':
        return '🏦 Virement';
      case 'CHEQUE':
        return '📄 Chèque';
      default:
        return mode;
    }
  };

  if (user?.role !== 'SUPER_ADMIN') {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">Accès réservé aux super administrateurs</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Bouton retour */}
      <button
        onClick={() => router.push('/dashboard')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au tableau de bord
      </button>

      <div>
        <h1 className="text-3xl font-bold">Validation des paiements</h1>
        <p className="text-gray-600">
          Gérez les paiements en attente de validation
          {paiements.length > 0 && (
            <span className="ml-2 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
              {paiements.length} en attente
            </span>
          )}
        </p>
      </div>

      {paiements.length === 0 ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-12 text-center">
          <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <p className="text-green-800 text-lg font-medium">Aucun paiement en attente</p>
          <p className="text-green-600 mt-2">Tous les paiements ont été traités</p>
        </div>
      ) : (
        <div className="space-y-4">
          {paiements.map((paiement) => (
            <div
              key={paiement.id}
              className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold">{paiement.organisation.nom}</h3>
                    <span className="text-xs text-gray-500">@{paiement.organisation.slug}</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Plan <strong>{paiement.plan?.nom}</strong> ({paiement.periode === 'MENSUEL' ? 'Mensuel' : 'Annuel'})
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600">
                    {paiement.montant.toLocaleString()} XOF
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(paiement.dateCreation).toLocaleString('fr-FR')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Mode de paiement</div>
                  <div className="text-sm font-medium">
                    {getModePaiementLabel(paiement.modePaiement, paiement.metadata)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Référence interne</div>
                  <div className="text-sm font-mono text-gray-700">{paiement.reference}</div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleValider(paiement.id, true)}
                  disabled={processingId === paiement.id}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  {processingId === paiement.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  Valider et activer
                </button>

                <button
                  onClick={() => handleValider(paiement.id, false)}
                  disabled={processingId === paiement.id}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  {processingId === paiement.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  Rejeter
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Note d'information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>💡 Conseil :</strong> Vérifiez toujours la référence du reçu ou la transaction 
          avant de valider un paiement. Une fois validé, l'abonnement de l'organisation est 
          immédiatement activé.
        </p>
      </div>
    </div>
  );
}