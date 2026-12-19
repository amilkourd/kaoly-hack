// Le contenu de la carte à chaque étape : Today → Film → What did you find? → Sent.
// Toujours le format de R6 : un mot dans la pastille, « DATE: » puis une phrase, une citation à filet, de gros boutons en verre.
import { type RefObject, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { ArrowRight, AudioLines, Check, Images, Info, LayoutGrid, Navigation, Video, X } from 'lucide-react-native';
import { C, F } from '@/lib/theme';
import { JOB_TYPE, type Job } from '@/lib/data';
import { customerWords, machineArt, machineIcon, machineWords, slotStart, type Fault } from '@/lib/words';
import { CardText, cardStyles, GlacierArt, GlassButton, MachineArt, Pill, Ring, RoundGlass, Scrim, SwipeCard, VideoArt } from './card';
import { Press } from './press';

type Size = { w: number; h: number };

function useSize() {
  const [size, setSize] = useState<Size>({ w: 350, h: 439 });
  return {
    size,
    onLayout: (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
      const { width, height } = e.nativeEvent.layout;
      if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) setSize({ w: width, h: height });
    },
  };
}

/** Fond de la grande carte : la dernière vidéo de l'intervention, sinon la photo du type de machine, sinon l'image de marque Frost. */
function JobArt({ job, video, seed, size, play }: { job: Job; video?: string; seed: number; size: Size; play: boolean }) {
  if (video) return <VideoArt uri={video} play={play} />;
  const art = machineArt(job.equipement?.type);
  return art ? <MachineArt source={art} /> : <GlacierArt seed={seed} width={size.w} height={size.h} />;
}

/** R4 : la rangée de vignettes arrondies, une par job du jour : sa vidéo dès qu'elle existe, sinon la photo du type de machine. */
export function Thumbs({ jobs, videos, selectedId, onSelect }: { jobs: Job[]; videos: Record<string, string>; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <View style={st.thumbs}>
      {jobs.map((j) => {
        const active = j.id === selectedId;
        const side = active ? 62 : 48;
        const Icon = machineIcon(j.equipement?.type);
        const art = machineArt(j.equipement?.type);
        return (
          <Press
            key={j.id}
            onPress={() => onSelect(j.id)}
            label={`${j.client?.raison_sociale ?? 'Job'}${j.statut === 'terminee' ? ', reported' : ''}${j.est_test ? ', test job' : ''}`}
            state={{ selected: active }}
            style={{ width: side, height: side }}
            sink={0.84}
            wave={false}
          >
            <View style={[st.thumb, { borderRadius: active ? 20 : 16 }, active && st.thumbActive]}>
              {videos[j.id] ? (
                <VideoArt uri={videos[j.id]} play={false} />
              ) : art ? (
                <Image source={art} resizeMode="cover" style={[st.thumbArt, !active && { opacity: 0.62 }]} />
              ) : (
                <Icon size={active ? 27 : 21} strokeWidth={1.6} color={active ? C.text : C.tabIdle} />
              )}
            </View>
            {j.statut === 'terminee' ? (
              <View style={st.thumbDone}>
                <Check size={12} strokeWidth={3} color="#101010" />
              </View>
            ) : null}
            {j.est_test ? <View style={st.testDot} /> : null}
          </Press>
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
  onGo,
  onInfo,
}: {
  job: Job;
  index: number;
  video?: string;
  reported: Fault | null;
  onNext: () => void;
  onPrev: () => void;
  onFilm: () => void;
  /** Ouvre l'itinéraire vers le client. Absent si la base n'a ni coordonnées ni adresse. */
  onGo?: () => void;
  onInfo: () => void;
}) {
  const { size, onLayout } = useSize();
  const done = job.statut === 'terminee';
  const machine = machineWords(job.equipement?.type, job.materiel_libre);
  const line = done && reported ? `${reported.label}, confirmed on site` : [machine, job.client?.ville].filter(Boolean).join(' · ');
  return (
    <SwipeCard cardKey={job.id} fly onLeft={onNext} onRight={onPrev} onDown={onInfo}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onFilm} onLayout={onLayout} accessibilityRole="button" accessibilityLabel="Film this job">
        <JobArt job={job} video={video} seed={index} size={size} play />
        <Scrim />
      </Pressable>
      <View style={cardStyles.top} pointerEvents="box-none">
        <Pill text={done ? 'Reported' : (JOB_TYPE[job.type ?? ''] ?? 'Job')} />
        <RoundGlass icon={Info} label="Job details" onPress={onInfo} />
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText eyebrow={slotStart(job.creneau)} title={job.client?.raison_sociale ?? 'Unknown customer'} quote={line || null} />
        <View style={cardStyles.buttons}>
          {onGo ? <GlassButton icon={Navigation} label="Directions to the customer" onPress={onGo} wide /> : null}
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
  past,
  cameraRef,
  onCameraReady,
  onCameraError,
  recording,
  recLabel,
  onRecord,
  onLibrary,
  onBrowserRecord,
  onInfo,
}: {
  job: Job;
  index: number;
  video?: string;
  camera: boolean;
  /** Une seule phrase sur la machine (dernière intervention), tirée de la base. Rien si rien. */
  past: { when: string | null; sentence: string } | null;
  cameraRef: RefObject<CameraView | null>;
  onCameraReady: () => void;
  onCameraError: () => void;
  recording: boolean;
  recLabel: string;
  onRecord: () => void;
  onLibrary: () => void;
  /** Web sur téléphone : le navigateur ouvre sa propre caméra. */
  onBrowserRecord?: () => void;
  onInfo: () => void;
}) {
  const { size, onLayout } = useSize();
  const customer = job.client?.raison_sociale ?? 'Unknown customer';
  return (
    <SwipeCard cardKey={`film-${job.id}`} locked={recording} onDown={onInfo}>
      <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
        {camera ? (
          <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" mode="video" onCameraReady={onCameraReady} onMountError={onCameraError} />
        ) : (
          <JobArt job={job} video={video} seed={index} size={size} play />
        )}
        <Scrim clear={camera} />
      </View>
      <View style={cardStyles.top} pointerEvents="box-none">
        {recording ? <Pill text={recLabel} mono dot={C.rec} /> : <Pill text={machineWords(job.equipement?.type, job.materiel_libre) ?? 'Machine'} />}
        {recording ? null : <RoundGlass icon={Info} label="Job details" onPress={onInfo} />}
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        {recording ? null : past ? (
          <CardText eyebrow={past.when} title={past.sentence} quote={customer} quoteLines={1} />
        ) : (
          <CardText eyebrow={slotStart(job.creneau)} title={customer} />
        )}
        <View style={cardStyles.buttons}>
          {camera ? (
            <>
              <GlassButton icon={Images} label="Pick a video from the library" onPress={onLibrary} disabled={recording} />
              <GlassButton label={recording ? 'Stop recording' : 'Start recording'} onPress={onRecord} wide>
                <View style={recording ? st.recStop : st.recDot} />
              </GlassButton>
            </>
          ) : onBrowserRecord ? (
            <>
              <GlassButton icon={Images} label="Pick a video from the library" onPress={onLibrary} />
              <GlassButton icon={Video} label="Film with the phone camera" onPress={onBrowserRecord} wide />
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
  day,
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
  day: string | null;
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
        <AudioLines size={24} strokeWidth={2} color={C.text} />
      )}
    </GlassButton>
  ) : null;
  return (
    <SwipeCard cardKey={`find-${job.id}`} onRight={guess ? onConfirm : undefined} onLeft={onOther} onDown={onInfo} locked={listening}>
      <VideoArt uri={clipUri} play />
      <Scrim />
      <View style={cardStyles.top} pointerEvents="box-none">
        <Pill text={guess ? "Kelvin's guess" : (machineWords(job.equipement?.type, job.materiel_libre) ?? 'Machine')} />
        <RoundGlass icon={Info} label="Job details" onPress={onInfo} />
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText eyebrow={day} title={listening ? 'Listening' : (guess?.guess ?? 'What did you find?')} quote={transcript.trim() || customerWords(symptom)} />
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

/** Réussite : jouée une fois, après la confirmation des deux écritures en base. */
export function SentCard({ clipUri, machine, fault, customer, at, onNext }: { clipUri: string | null; machine?: string | null; fault: Fault | null; customer: string | null; at: string | null; onNext: () => void }) {
  const { size, onLayout } = useSize();
  const pop = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
    Animated.timing(halo, { toValue: 1, duration: 1100, useNativeDriver: true }).start();
  }, [pop, halo]);
  return (
    <SwipeCard cardKey="sent" fly onLeft={onNext} onRight={onNext}>
      <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
        {clipUri ? <VideoArt uri={clipUri} play /> : machineArt(machine) ? <MachineArt source={machineArt(machine)!} /> : <GlacierArt seed={0} width={size.w} height={size.h} />}
        <Scrim />
      </View>
      <View style={cardStyles.top} pointerEvents="box-none">
        <Pill text="Report saved" />
      </View>
      <View style={st.sentTop} pointerEvents="none">
        <Animated.View style={[st.halo, { opacity: halo.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }] }]} />
        <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }}>
          <View style={st.sentDisc}>
            <Check size={54} strokeWidth={2.6} color="#15110B" />
          </View>
        </Animated.View>
      </View>
      <View style={cardStyles.bottom} pointerEvents="box-none">
        <CardText eyebrow={at} title={fault ? `${fault.label}, confirmed on site` : 'Confirmed on site'} quote={customer} quoteLines={1} />
        <View style={cardStyles.buttons}>
          <GlassButton icon={ArrowRight} label="Back to today" onPress={onNext} wide />
        </View>
      </View>
    </SwipeCard>
  );
}

const st = StyleSheet.create({
  thumbs: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, height: 62 },
  thumb: { flex: 1, overflow: 'hidden', backgroundColor: C.tile, borderWidth: 1, borderColor: C.glassLine, alignItems: 'center', justifyContent: 'center' },
  thumbActive: { borderWidth: 2.5, borderColor: C.thumbLine },
  // La machine est dans les deux tiers hauts de la photo : on cadre dessus.
  thumbArt: { position: 'absolute', left: '-18%', top: '-8%', width: '136%', height: '170%' },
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
  sentTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '58%', alignItems: 'center', justifyContent: 'center' },
  sentDisc: { width: 112, height: 112, borderRadius: 56, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 3, borderColor: C.accent },
  recDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.rec },
  recStop: { width: 20, height: 20, borderRadius: 6, backgroundColor: C.rec },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 28 },
  waveBar: { width: 4, borderRadius: 2, backgroundColor: '#101010' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 24 },
  pct: { fontFamily: F.mono, fontSize: 40, color: C.number },
  centerTitle: { fontFamily: F.medium, fontSize: 22, color: C.text },
});
