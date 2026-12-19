// Les feuilles : tout ce qui ne tient pas dans le budget de texte d'un écran vit ici, en mots, sans aucun code.
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Clock, History, Image as ImageIcon, MapPin, Navigation, MessageCircle, Phone, Sparkles, Store, UserRound, Video, X, type LucideIcon } from 'lucide-react-native';
import { C, F, R } from '@/lib/theme';
import type { Job, JobContext, Technician } from '@/lib/data';
import { Press } from './press';
import { FAULTS, customerWords, faultOf, machineWords, plainReport, type Fault } from '@/lib/words';
import type { BrainVisit } from '@/lib/brain';
import { jobAddress } from '@/lib/go';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.wrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={[st.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={st.handle} />
          <View style={st.head}>
            <Text style={st.title} numberOfLines={2}>
              {title}
            </Text>
            <Press onPress={onClose} hitSlop={12} label="Close" style={st.close} sink={0.84}>
              <X size={20} strokeWidth={2} color={C.text} />
            </Press>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Les 14 pannes en grosses tuiles : une icône, des mots. */
export function FaultSheet({ open, onClose, onPick, suggested }: { open: boolean; onClose: () => void; onPick: (f: Fault) => void; suggested?: string | null }) {
  return (
    <Sheet open={open} onClose={onClose} title="What is it really?">
      <View style={st.grid}>
        {FAULTS.map((f) => {
          const Icon = f.icon;
          const hot = suggested === f.code;
          return (
            <Press key={f.code} onPress={() => onPick(f)} label={f.label} style={[st.tile, hot && { borderColor: C.accent }]} sink={0.94}>
              <Icon size={30} strokeWidth={1.6} color={hot ? C.accent : C.text} />
              <Text style={st.tileText} numberOfLines={2}>
                {f.label}
              </Text>
            </Press>
          );
        })}
      </View>
    </Sheet>
  );
}

function Row({ icon: Icon, children, sub, onPress, label }: { icon: LucideIcon; children: ReactNode; sub?: string | null; onPress?: () => void; label?: string }) {
  const body = (
    <>
      <View style={[st.rowIcon, onPress && { backgroundColor: C.accent }]}>
        <Icon size={20} strokeWidth={onPress ? 2 : 1.7} color={onPress ? '#15110B' : C.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.rowText}>{children}</Text>
        {sub ? <Text style={st.rowSub}>{sub}</Text> : null}
      </View>
    </>
  );
  return onPress ? (
    <Press onPress={onPress} label={label ?? 'Open'} style={st.row} sink={0.97} wave={false}>
      {body}
    </Press>
  ) : (
    <View style={st.row}>{body}</View>
  );
}

function niceDate(iso: string | null) {
  if (!iso) return null;
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Feuille de détail d'un job : ce qui est joint à la vidéo, en clair. */
export function JobSheet({
  open,
  onClose,
  job,
  ctx,
  lastSeen,
  onGo,
  filmedAt,
  located,
}: {
  open: boolean;
  onClose: () => void;
  job: Job | null;
  ctx: JobContext | null;
  /** Dernière intervention sur la machine d'après le Cerveau Brévane (rien si la réponse est vide). */
  lastSeen: BrainVisit | null;
  /** Ouvre l'itinéraire vers le client. */
  onGo?: () => void;
  filmedAt: Date | null;
  located: 'yes' | 'no' | 'pending' | null;
}) {
  if (!job) return null;
  const symptom = customerWords(job.symptome ?? ctx?.originSymptom);
  const guess = faultOf(job.panne_predite);
  const confirmed = faultOf(ctx?.report?.code_panne);
  const last = ctx?.history[0];
  const lastFault = faultOf(last?.code_panne);
  const address = jobAddress(job);
  return (
    <Sheet open={open} onClose={onClose} title={job.client?.raison_sociale ?? 'This job'}>
      {address ? (
        <Row icon={onGo ? Navigation : Store} onPress={onGo} label="Directions to the customer" sub={onGo ? 'Tap for directions' : null}>
          {address}
        </Row>
      ) : null}
      <Row icon={Clock} sub={machineWords(job.equipement?.type, job.materiel_libre)}>
        {job.creneau ? job.creneau.replace('-', ' to ') : 'No time slot'}
      </Row>
      {symptom ? (
        <Row icon={MessageCircle} sub="What the customer said">
          {symptom}
        </Row>
      ) : null}
      {guess ? (
        <Row icon={Sparkles} sub="Kelvin's guess, to confirm on site">
          {guess.label}
        </Row>
      ) : null}
      {confirmed ? (
        <Row icon={Video} sub="Confirmed on site">
          {confirmed.label}
        </Row>
      ) : null}
      {lastSeen ? (
        <Row icon={History} sub={['Last visit', faultOf(lastSeen.codePanne)?.label, lastSeen.date ? niceDate(lastSeen.date) : null].filter(Boolean).join(' · ')}>
          {plainReport(lastSeen.summary) ?? 'No report on file'}
        </Row>
      ) : (
        <Row icon={History} sub={last ? [lastFault?.label, niceDate(last.date)].filter(Boolean).join(' · ') || null : null}>
          {!ctx ? 'Loading past visits' : ctx.history.length === 0 ? 'First visit on this machine' : `${ctx.history.length} past visit${ctx.history.length > 1 ? 's' : ''}`}
        </Row>
      )}
      <Row icon={Phone} sub={ctx?.call?.resume ?? null}>
        {ctx?.call ? 'Customer call attached' : 'No call for this job'}
      </Row>
      {filmedAt ? (
        <Row icon={MapPin}>
          {located === 'yes' ? 'Time and location attached' : located === 'pending' ? 'Time attached, locating' : 'Time attached, no location'}
        </Row>
      ) : null}
    </Sheet>
  );
}

/** Feuille de profil : choisir le technicien (Paris ou Lyon) d'un toucher, sans mot de passe. */
export function ProfileSheet({
  open,
  onClose,
  techs,
  current,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  techs: Technician[];
  current: Technician | null;
  onPick: (t: Technician) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Who is working today?">
      {techs.map((t) => {
        const on = t.userId === current?.userId;
        return (
          <Press key={t.userId} onPress={() => onPick(t)} label={`${t.nom}, ${t.site === 'lyon' ? 'Lyon' : 'Paris'}`} state={{ selected: on }} style={[st.who, on && { borderColor: C.accent }]} sink={0.96}>
            <View style={[st.rowIcon, { backgroundColor: on ? C.accent : '#2C2D31' }]}>
              {on ? <Check size={22} strokeWidth={2.4} color="#15110B" /> : <UserRound size={20} strokeWidth={1.7} color={C.text} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.rowText}>{t.nom}</Text>
              <Text style={st.rowSub}>{t.site === 'lyon' ? 'Lyon' : 'Paris'}</Text>
            </View>
          </Press>
        );
      })}
    </Sheet>
  );
}

/** Feuille d'information : la mention sur les noms de panne vit ici, une seule fois. */
export function InfoSheet({ open, onClose, day, showTests }: { open: boolean; onClose: () => void; day: string | null; showTests: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} title="Frost">
      {day ? (
        <Row icon={Clock} sub="The demo day in the case data">
          {niceDate(day)}
        </Row>
      ) : null}
      <Row icon={Sparkles}>Fault names are inferred from past customer reports, the case has no code table.</Row>
      <Row icon={ImageIcon}>Machine pictures are AI-generated illustrations of the machine type, not photos of the site.</Row>
      {showTests ? <Row icon={Video}>Jobs with a coloured dot are test jobs.</Row> : null}
    </Sheet>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    maxHeight: '86%',
    backgroundColor: C.sheet,
    borderTopLeftRadius: R.card,
    borderTopRightRadius: R.card,
    paddingHorizontal: 22,
    paddingTop: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: C.glassLine,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)', marginBottom: 20 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginBottom: 20 },
  title: { flex: 1, fontFamily: F.medium, fontSize: 24, lineHeight: 30, color: C.text, letterSpacing: -0.2 },
  close: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.9%',
    height: 112,
    borderRadius: R.tile,
    backgroundColor: C.tile,
    borderWidth: 1,
    borderColor: C.glassLine,
    padding: 18,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  tileText: { fontFamily: F.medium, color: C.text, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 13 },
  rowIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontFamily: F.text, color: C.text, fontSize: 16, lineHeight: 22 },
  rowSub: { fontFamily: F.text, color: C.label, fontSize: 14, lineHeight: 19, marginTop: 2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, overflow: 'hidden', borderRadius: R.tile, backgroundColor: C.tile, borderWidth: 1, borderColor: C.glassLine, marginBottom: 12 },
});
