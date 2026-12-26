import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { VIDEO_SOURCES } from '@/src/data/videos';
import type { VideoId } from '@/src/storage/progress';
import { colors, radii } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Button, IconButton } from './ui/Button';
import { Gloss } from './ui/Gloss';
import { Icon } from './ui/Icon';
import { Screen } from './ui/Screen';
import { TopBar } from './ui/TopBar';

type Props = {
  videoId: VideoId;
  /** Skip is locked the first time (document rule), unlocked afterwards */
  canSkip: boolean;
  onFinished: () => void;
  onBack?: () => void;
};

export function VideoScreen({ videoId, canSkip, onFinished, onBack }: Props) {
  const meta = VIDEO_SOURCES[videoId];
  const [progress, setProgress] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);
  const finishedRef = useRef(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  // largest box with the video's own shape that fits the free space (no black bars)
  const boxW = Math.min(area.w, area.h * meta.ratio);

  const player = useVideoPlayer(meta.source, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
    try {
      p.play();
    } catch {
      // autoplay blocked (web) – handled below
    }
  });

  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const failed = status === 'error';

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      player.pause();
    } catch {
      // ignore
    }
    onFinished();
  };

  useEventListener(player, 'playToEnd', () => {
    setProgress(1);
    finish();
  });

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    const d = player.duration;
    if (d > 0) setProgress(currentTime / d);
  });

  // start once the file is ready (on web the play() above runs before the element exists)
  const started = useRef(false);
  useEffect(() => {
    if (status !== 'readyToPlay' || started.current) return;
    started.current = true;
    player.play();
  }, [status, player]);

  // Browsers block autoplay with sound until the user taps: show a big play button.
  useEffect(() => {
    if (isPlaying) return;
    const t = setTimeout(() => {
      if (!player.playing && !finishedRef.current) setNeedsTap(true);
    }, 1500);
    return () => clearTimeout(t);
  }, [isPlaying, player]);

  const toggleMute = () => {
    // expo-video exposes mute as a settable property (documented API)
    // eslint-disable-next-line react-hooks/immutability
    player.muted = !player.muted;
  };

  const retry = () => {
    started.current = false; // play again as soon as it is ready
    player.replaceAsync(meta.source).catch(() => {});
  };

  const toggle = () => {
    if (player.playing) player.pause();
    else player.play();
  };

  const loading = status === 'loading' || status === 'idle';

  return (
    <Screen
      header={<TopBar title={meta.title} subtitle="فيديو المهمة" onBack={onBack} />}
      footer={
        <View style={styles.footer}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(progress, 1) * 100}%` }]} />
          </View>
          <View style={styles.controls}>
            <IconButton icon={isPlaying ? 'pause' : 'play'} label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'} onPress={toggle} />
            <IconButton icon={muted ? 'mute' : 'sound'} label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} onPress={toggleMute} />
            <View style={{ flex: 1 }}>
              {canSkip || failed ? (
                <Button title="تخطي" icon="⏭" variant="secondary" size="md" onPress={finish} />
              ) : (
                <View style={styles.locked} accessibilityLabel="التخطي غير متاح في المشاهدة الأولى">
                  <Text style={styles.lockedText}>التخطي متاح بعد المشاهدة الأولى</Text>
                  <Icon name="lock" size={26} />
                </View>
              )}
            </View>
          </View>
        </View>
      }
    >
      <View style={styles.area} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <View style={[styles.player, { width: boxW, height: boxW / meta.ratio }]}>
        <VideoView style={styles.video} player={player} contentFit="contain" nativeControls={false} />

        {loading && !failed ? (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color={colors.sun} />
            <Text style={styles.overlayText}>جاري تحميل الفيديو…</Text>
          </View>
        ) : null}

        {needsTap && !isPlaying && !failed && !loading ? (
          <Pressable style={styles.overlay} onPress={() => player.play()} accessibilityLabel="تشغيل الفيديو">
            <Gloss tone="sun" radius={50} depth={8} style={styles.bigPlay}>
              <Icon name="play" size={60} />
            </Gloss>
            <Text style={styles.overlayText}>اضغط لتشغيل الفيديو</Text>
          </Pressable>
        ) : null}

        {failed ? (
          <View style={styles.overlay}>
            <Text style={styles.overlayText}>الفيديو لم يُحمَّل، حاول مرة أخرى</Text>
            <Button title="إعادة المحاولة" icon="🔄" onPress={retry} style={{ minWidth: 220 }} />
            <Button title="متابعة المهمة" icon="🚀" variant="secondary" size="md" onPress={finish} style={{ minWidth: 220 }} />
          </View>
        ) : null}

      </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  player: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 5,
    borderColor: '#8FA0F5',
  },
  video: { width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: 'rgba(10,7,35,0.6)',
    padding: 16,
  },
  overlayText: { fontFamily: fonts.bold, color: colors.white, fontSize: 16, textAlign: 'center' },
  bigPlay: { width: 100, height: 106 },
  footer: { gap: 10 },
  track: { height: 14, borderRadius: 7, backgroundColor: '#0B0F3C', borderWidth: 2, borderColor: '#8FA0F5', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.sun },
  controls: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  locked: {
    minHeight: 50,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: '#5A66B8',
    backgroundColor: 'rgba(12,16,60,0.75)',
    flexDirection: 'row-reverse',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  lockedText: { fontFamily: fonts.bold, color: colors.onDarkSoft, fontSize: 14, textAlign: 'center' },
});
