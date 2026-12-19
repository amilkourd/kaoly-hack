// Les feuilles : tout ce qui ne tient pas dans le budget de texte d'un écran vit ici, en mots, sans aucun code.
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, History, MapPin, MessageCircle, Phone, Sparkles, Store, UserRound, Video, X, type LucideIcon } from 'lucide-react-native';
import { C, F, R } from '@/lib/theme';
import type { Job, JobContext, Technician } from '@/lib/data';
import { FAULTS, customerWords, faultOf, machineWords, type Fault } from '@/lib/words';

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
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close" style={({ pressed }) => [st.close, pressed && { backgroundColor: '#2C2D31' }]}>
              <X size={20} strokeWidth={2} color={C.text} />
            </Pressable>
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
            <Pressable
              key={f.code}
              onPress={() => onPick(f)}
              accessibilityRole="button"
              accessibilityLabel={f.label}
              style={({ pressed }) => [st.tile, hot && { borderColor: C.accent }, pressed && { backgroundColor: '#2C2D31', transform: [{ scale: 0.97 }] }]}
            >
              <Icon size={30} strokeWidth={1.6} color={hot ? C.accent : C.text} />
              <Text style={st.tileText} numberOfLines={2}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

function Row({ icon: Icon, children, sub }: { icon: LucideIcon; children: ReactNode; sub?: string | null }) {
  return (
    <View style={st.row}>
      <View style={st.rowIcon}>
        <Icon size={20} strokeWidth={1.7} color={C.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.rowText}>{children}</Text>
        {sub ? <Text style={st.rowSub}>{sub}</Text> : null}
      </View>
    </View>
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
  filmedAt,
  located,
}: {
  open: boolean;
  onClose: () => void;
  job: Job | null;
  ctx: JobContext | null;
  filmedAt: Date | null;
  located: 'yes' | 'no' | 'pending' | null;
}) {
  if (!job) return null;
  const symptom = customerWords(job.symptome ?? ctx?.originSymptom);
  const guess = faultOf(job.panne_predite);
  const confirmed = faultOf(ctx?.report?.code_panne);
  const last = ctx?.history[0];
  const lastFault = faultOf(last?.code_panne);
  const address = [job.client?.adresse, job.client?.ville].filter(Boolean).join(', ');
  return (
    <Sheet open={open} onClose={onClose} title={job.client?.raison_sociale ?? 'This job'}>
      {address ? <Row icon={Store}>{address}</Row> : null}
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
      <Row icon={History} sub={last ? [lastFault?.label, niceDate(last.date)].filter(Boolean).join(' · ') || null : null}>
        {!ctx ? 'Loading past visits' : ctx.history.length === 0 ? 'First visit on this machine' : `${ctx.history.length} past visit${ctx.history.length > 1 ? 's' : ''}`}
      </Row>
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

/** Feuille d'information : qui est connecté, et la mention sur les noms de panne (une seule fois, ici). */
export function InfoSheet({ open, onClose, tech, day, showTests }: { open: boolean; onClose: () => void; tech: Technician | null; day: string | null; showTests: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} title="Frost">
      {tech ? (
        <Row icon={UserRound} sub="No password needed for the demo">
          {tech.nom}, {tech.site === 'lyon' ? 'Lyon' : 'Paris'}
        </Row>
      ) : null}
      {day ? (
        <Row icon={Clock} sub="The demo day in the case data">
          {niceDate(day)}
        </Row>
      ) : null}
      <Row icon={Sparkles}>Fault names are inferred from past customer reports, the case has no code table.</Row>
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
  title: { flex: 1, fontFamily: F.display, fontSize: 28, lineHeight: 33, color: C.text, letterSpacing: -0.4 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.9%',
    height: 112,
    borderRadius: R.tile,
    backgroundColor: C.tile,
    borderWidth: 1,
    borderColor: C.glassLine,
    padding: 18,
    justifyContent: 'space-between',
  },
  tileText: { color: C.text, fontSize: 17, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 13 },
  rowIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  rowText: { color: C.text, fontSize: 17, lineHeight: 23 },
  rowSub: { color: C.label, fontSize: 15, lineHeight: 20, marginTop: 2 },
});
