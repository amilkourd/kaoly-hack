// Le contenu de la carte à chaque étape : Today → Film → What did you find? → Sent.
import { type RefObject, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { ArrowRight, AudioLines, Check, Clock, Images, Info, LayoutGrid, Sparkles, Video, X } from 'lucide-react-native';
import { C, F, R } from '@/lib/theme';
import type { Job } from '@/lib/data';
import { customerWords, machineWords, slotStart, type Fault } from '@/lib/words';
import { CardText, cardStyles, GlacierArt, GlassButton, Pill, Ring, RoundGlass, Scrim, SwipeCard, VideoArt } from './card';

type Size = { w: number; h: number };

function useSize() {
  const [size, setSize] = useState<Size>({ w: 350, h: 460 });
  return {
    size,
    onLayout: (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
      const { width, height } = e.nativeEvent.layout;
      if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) setSize({ w: width, h: height });
    },
  };
}

/** Fond de carte : la dernière vidéo de l'intervention, sinon l'image de marque Frost. */
function JobArt({ video, seed, size, play }: { video?: string; seed: number; size: Size; play: boolean }) {
  return video ? <VideoArt uri={video} play={play} /> : <GlacierArt seed={seed} width={size.w} height={size.h} />;
}

/** R4 : la rangée de vignettes arrondies, une par job du jour. */
export function Thumbs({ jobs, videos, selectedId, onSelect }: { jobs: Job[]; videos: Record<string, string>; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <View style={st.thumbs}>
      {jobs.map((j, i) => {
        const active = j.id === selectedId;
        const side = active ? 62 : 48;
        return (
          <Pressable
            key={j.id}
            onPress={() => onSelect(j.id)}
            accessibilityRole="button"
            accessibilityLabel={`${j.client?.raison_sociale ?? 'Job'}${j.statut === 'terminee' ? ', reported' : ''}${j.est_test ? ', test job' : ''}`}
            accessibilityState={{ selected: active }}
            style={{ width: side, height: side }}
          >
            <View style={[st.thumb, { borderRadius: active ? 20 : 16 }, active && st.thumbActive, !active && { opacity: 0.72 }]}>
              <JobArt video={videos[j.id]} seed={i} size={{ w: side, h: side }} play={false} />
            </View>
            {j.statut === 'terminee' ? (
              <View style={st.thumbDone}>
                <Check size={12} strokeWidth={3} color="#101010" />
              </View>
            ) : null}
            {j.est_test ? <View style={st.testDot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function TodayCard({
  job,
  index,
  video,
  reported,
  onNext,
  onPrev,
  onFilm,
  onInfo,
}: {
  job: Job;
  index: number;
  video?: string;
  reported: Fault | null;
  onNext: () => void;
  onPrev: () => void;
  onFilm: () => void;
  onInfo: () => void;
}) {
  const { size, onLayout } = useSize();
  const done = job.statut === 'terminee';
  const machine = machineWords(job.equipement?.type, job.materiel_libre);
  const line = done && reported ? `${reported.label}, confirmed on site` : [machine, job.client?.ville].filter(Boolean).join(' · ');
  return (
    <SwipeCard cardKey={job.id} fly onLeft={onNext} onRight={onPrev} onDown={onInfo}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onFilm} onLayout={onLayout} accessibilityRole="button" accessibilityLabel="Film this job">
        <JobArt video={video} seed={index} size={size} play />
        <Scrim />
      </Pressable>
      <View style={cardStyles.top} pointerEvents="box-none">
        <Pill icon={done ? Check : Clock} text={slotStart(job.creneau) ?? undefined} mono />
        <RoundGlass icon={Info} label="Job details" onPress={onInfo} />
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText title={job.client?.raison_sociale ?? 'Unknown customer'} quote={line || null} quoteLines={1} />
        <View style={cardStyles.buttons}>
          <GlassButton icon={Video} label="Film this job" onPress={onFilm} wide />
        </View>
      </View>
    </SwipeCard>
  );
}

export function FilmCard({
  job,
  index,
  video,
  camera,
  cameraRef,
  onCameraReady,
  onCameraError,
  recording,
  recLabel,
  onRecord,
  onLibrary,
  onClose,
  onInfo,
}: {
  job: Job;
  index: number;
  video?: string;
  camera: boolean;
  cameraRef: RefObject<CameraView | null>;
  onCameraReady: () => void;
  onCameraError: () => void;
  recording: boolean;
  recLabel: string;
  onRecord: () => void;
  onLibrary: () => void;
  onClose: () => void;
  onInfo: () => void;
}) {
  const { size, onLayout } = useSize();
  return (
    <SwipeCard cardKey={`film-${job.id}`} locked={recording} onDown={onInfo}>
      <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
        {camera ? (
          <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" mode="video" onCameraReady={onCameraReady} onMountError={onCameraError} />
        ) : (
          <JobArt video={video} seed={index} size={size} play />
        )}
        {camera ? null : <Scrim />}
      </View>
      <View style={cardStyles.top} pointerEvents="box-none">
        {recording ? <Pill text={recLabel} mono /> : <RoundGlass icon={X} label="Back to today" onPress={onClose} />}
        {recording ? null : <RoundGlass icon={Info} label="Job details" onPress={onInfo} />}
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        {camera ? null : <CardText title={job.client?.raison_sociale ?? 'Unknown customer'} />}
        <View style={[cardStyles.buttons, { alignItems: 'center' }]}>
          {camera ? (
            <>
              <GlassButton icon={Images} label="Pick a video from the library" onPress={onLibrary} disabled={recording} />
              <GlassButton label={recording ? 'Stop recording' : 'Start recording'} onPress={onRecord} wide>
                <View style={recording ? st.recStop : st.recDot} />
              </GlassButton>
            </>
          ) : (
            <GlassButton icon={Images} label="Pick a video from the library" onPress={onLibrary} wide />
          )}
        </View>
      </View>
    </SwipeCard>
  );
}

export function FindCard({
  job,
  clipUri,
  guess,
  symptom,
  transcript,
  listening,
  level,
  canDictate,
  onConfirm,
  onOther,
  onWave,
  onInfo,
}: {
  job: Job;
  clipUri: string;
  guess: Fault | null;
  symptom: string | null;
  transcript: string;
  listening: boolean;
  level: number;
  canDictate: boolean;
  onConfirm: () => void;
  onOther: () => void;
  onWave: () => void;
  onInfo: () => void;
}) {
  const bars = [0.45, 0.8, 1, 0.7, 0.4];
  const wave = canDictate ? (
    <GlassButton label={listening ? 'Stop dictation' : 'Say what you found'} onPress={onWave} tone={listening ? 'accent' : undefined}>
      {listening ? (
        <View style={st.wave}>
          {bars.map((b, i) => (
            <View key={i} style={[st.waveBar, { height: 5 + 21 * b * (0.25 + level * 0.75) }]} />
          ))}
        </View>
      ) : (
        <AudioLines size={26} strokeWidth={2} color={C.text} />
      )}
    </GlassButton>
  ) : null;
  const GuessIcon = guess?.icon ?? Sparkles;
  return (
    <SwipeCard cardKey={`find-${job.id}`} onRight={guess ? onConfirm : undefined} onLeft={onOther} onDown={onInfo} locked={listening}>
      <VideoArt uri={clipUri} play />
      <Scrim />
      <View style={cardStyles.top} pointerEvents="box-none">
        <Pill icon={GuessIcon} />
        <RoundGlass icon={Info} label="Job details" onPress={onInfo} />
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText title={listening ? 'Listening' : (guess?.guess ?? 'What did you find?')} quote={transcript.trim() || customerWords(symptom)} />
        <View style={cardStyles.buttons}>
          {guess ? (
            <>
              <GlassButton icon={X} label="No, pick another fault" onPress={onOther} wide disabled={listening} />
              {wave}
              <GlassButton icon={Check} label="Yes, confirm this fault" onPress={onConfirm} wide disabled={listening} />
            </>
          ) : (
            <>
              <GlassButton icon={LayoutGrid} label="Pick the fault" onPress={onOther} wide disabled={listening} />
              {wave}
            </>
          )}
        </View>
      </View>
    </SwipeCard>
  );
}

/** Envoi en cours : l'anneau suit les octets réellement envoyés, puis les deux écritures en base. */
export function SendingCard({ clipUri, ratio, label }: { clipUri: string; ratio: number; label: string }) {
  return (
    <SwipeCard cardKey="sending" locked>
      <VideoArt uri={clipUri} play />
      <Scrim strong />
      <View style={st.center}>
        <Ring ratio={ratio}>
          <Text style={st.pct}>{Math.round(ratio * 100)}</Text>
        </Ring>
        <Text style={st.centerTitle}>{label}</Text>
      </View>
    </SwipeCard>
  );
}

export function SentCard({ clipUri, fault, customer, onNext }: { clipUri: string | null; fault: Fault | null; customer: string | null; onNext: () => void }) {
  const { size, onLayout } = useSize();
  return (
    <SwipeCard cardKey="sent" fly onLeft={onNext} onRight={onNext}>
      <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
        {clipUri ? <VideoArt uri={clipUri} play /> : <GlacierArt seed={0} width={size.w} height={size.h} />}
        <Scrim strong />
      </View>
      <View style={[st.center, { bottom: 150 }]}>
        <Ring ratio={1} size={132}>
          <Check size={58} strokeWidth={2.4} color={C.text} />
        </Ring>
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText title="Sent" quote={[fault?.label, customer].filter(Boolean).join(' · ') || null} quoteLines={1} />
        <View style={cardStyles.buttons}>
          <GlassButton icon={ArrowRight} label="Back to today" onPress={onNext} wide />
        </View>
      </View>
    </SwipeCard>
  );
}

const st = StyleSheet.create({
  thumbs: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, height: 62 },
  thumb: { flex: 1, overflow: 'hidden', backgroundColor: C.card },
  thumbActive: { borderWidth: 2.5, borderColor: C.thumbLine },
  thumbDone: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.number,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testDot: { position: 'absolute', left: -2, bottom: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: C.testDot, borderWidth: 2, borderColor: C.bg },
  recDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.rec },
  recStop: { width: 22, height: 22, borderRadius: 6, backgroundColor: C.rec },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 28 },
  waveBar: { width: 4, borderRadius: 2, backgroundColor: '#101010' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 26 },
  pct: { fontFamily: F.mono, fontSize: 44, color: C.number, letterSpacing: -1 },
  centerTitle: { fontFamily: F.display, fontSize: 26, color: C.text, letterSpacing: -0.3 },
});

export const R_CARD = R.card;
