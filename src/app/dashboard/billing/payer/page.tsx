'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeft, CreditCard, Banknote, Loader2 } from 'lucide-react';
import api from '@/lib/api';

interface Plan {
  id: string;
  type: string;
  nom: string;
  description: string;
  prixMensuel: number;
  prixAnnuel: number;
  maxMembres: number | null;
  maxUtilisateurs: number | null;
  fonctionnalites: any;
}

export default function PayerPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const planId = searchParams.get('planId');

  const [plan, setPlan] = useState<Plan | null>(null);
  const [periode, setPeriode] = useState<'MENSUEL' | 'ANNUEL'>('MENSUEL');
  const [modePaiement, setModePaiement] = useState<'CASH' | 'CINETPAY'>('CASH');
  const [reference, setReference] = useState('');
  const [numeroTelephone, setNumeroTelephone] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');

  useEffect(() => {
    if (!planId) {
      router.push('/dashboard/billing');
      return;
    }
    fetchPlan();
  }, [planId]);

  const fetchPlan = async () => {
    try {
      const res = await api.get('/billing/plans');
      const found = res.data.find((p: Plan) => p.id === planId);
      if (found) {
        setPlan(found);
      } else {
        router.push('/dashboard/billing');
      }
    } catch (error) {
      console.error('Erreur:', error);
      router.push('/dashboard/billing');
    } finally {
      setLoading(false);
    }
  };

  const calculerMontant = () => {
    if (!plan) return 0;
    return periode === 'MENSUEL' ? plan.prixMensuel : plan.prixAnnuel;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    setSucces('');
    setSubmitting(true);

    try {
      const payload: any = {
        planId: parseInt(planId!),
        periode,
        modePaiement,
      };

      if (modePaiement === 'CASH' && reference) {
        payload.reference = reference;
      }

      if (modePaiement === 'CINETPAY' && numeroTelephone) {
        payload.numeroTelephone = numeroTelephone;
      }

      const res = await api.post('/billing/payer', payload);
      
      setSucces(res.data.message);
      
      // Redirection après 2 secondes
      setTimeout(() => {
        router.push('/dashboard/billing/historique');
      }, 2000);
    } catch (error: any) {
      setErreur(error.response?.data?.message || 'Erreur lors de la création du paiement');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!plan) return null;

  const montant = calculerMontant();

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Bouton retour */}
      <button
        onClick={() => router.push('/dashboard/billing')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux plans
      </button>

      <div>
        <h1 className="text-3xl font-bold">Finaliser votre abonnement</h1>
        <p className="text-gray-600">Plan {plan.nom}</p>
      </div>

      {/* Résumé du plan */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-xl font-bold">{plan.nom}</h2>
            <p className="text-gray-600">{plan.description}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">
              {montant.toLocaleString()} XOF
            </div>
            <div className="text-sm text-gray-600">
              {periode === 'MENSUEL' ? 'par mois' : 'par an'}
            </div>
          </div>
        </div>

        {/* Choix de la période */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <button
            type="button"
            onClick={() => setPeriode('MENSUEL')}
            className={`p-4 border-2 rounded-lg text-left transition ${
              periode === 'MENSUEL'
                ? 'border-blue-600 bg-white'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="font-medium">Mensuel</div>
            <div className="text-sm text-gray-600">
              {plan.prixMensuel.toLocaleString()} XOF/mois
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPeriode('ANNUEL')}
            className={`p-4 border-2 rounded-lg text-left transition ${
              periode === 'ANNUEL'
                ? 'border-blue-600 bg-white'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="font-medium">Annuel</div>
            <div className="text-sm text-gray-600">
              {plan.prixAnnuel.toLocaleString()} XOF/an
            </div>
            <div className="text-xs text-green-600 mt-1">
              Économisez {Math.round((1 - plan.prixAnnuel / (plan.prixMensuel * 12)) * 100)}%
            </div>
          </button>
        </div>
      </div>

      {/* Formulaire de paiement */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Mode de paiement */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Mode de paiement
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setModePaiement('CASH')}
              className={`p-4 border-2 rounded-lg text-left transition ${
                modePaiement === 'CASH'
                  ? 'border-blue-600 bg-white'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Banknote className="h-5 w-5 text-green-600" />
                <span className="font-medium">Espèces</span>
              </div>
              <p className="text-sm text-gray-600">
                Paiement en cash au bureau
              </p>
            </button>

            <button
              type="button"
              onClick={() => setModePaiement('CINETPAY')}
              className={`p-4 border-2 rounded-lg text-left transition ${
                modePaiement === 'CINETPAY'
                  ? 'border-blue-600 bg-white'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                <span className="font-medium">Mobile Money</span>
              </div>
              <p className="text-sm text-gray-600">
                Orange, MTN, Moov, Wave
              </p>
            </button>
          </div>
        </div>

        {/* Champ pour paiement CASH */}
        {modePaiement === 'CASH' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Numéro de reçu (optionnel)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ex: RECU-2026-001"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Si vous avez déjà payé en espèces, indiquez le numéro de reçu
            </p>
          </div>
        )}

        {/* Champ pour paiement CINETPAY */}
        {modePaiement === 'CINETPAY' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Numéro de téléphone Mobile Money
            </label>
            <input
              type="tel"
              value={numeroTelephone}
              onChange={(e) => setNumeroTelephone(e.target.value)}
              placeholder="Ex: 0701020304"
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Vous recevrez une demande de paiement sur ce numéro
            </p>
          </div>
        )}

        {/* Messages */}
        {erreur && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
            {erreur}
          </div>
        )}

        {succes && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-800">
            ✓ {succes}
          </div>
        )}

        {/* Bouton de soumission */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Traitement en cours...
            </span>
          ) : (
            `Confirmer le paiement de ${montant.toLocaleString()} XOF`
          )}
        </button>
      </form>

      {/* Note d'information */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          <strong>💡 Note :</strong> Pour les paiements en espèces, votre abonnement sera activé
          après validation par un administrateur. Pour Mobile Money, l'activation est immédiate
          après confirmation du paiement.
        </p>
      </div>
    </div>
  );
}