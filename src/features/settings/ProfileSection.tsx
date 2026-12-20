import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Screen, Text, Button, Field, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, layout, radii, spacing, typeScale } from '../../ui/theme';
import { getProfile, setProfile, type Profile } from '../../data/settings';
import { sanitizeName } from '../../domain/profile';

export function ProfileSection() {
  const { tokens } = useTheme();
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');

  useEffect(() => {
    let cancelled = false;
    getProfile().then((p) => {
      if (!cancelled) {
        setProfileState(p);
        setFirstName(p.firstName ?? '');
        setSurname(p.surname ?? '');
      }
    });
    return () => { cancelled = true; };
  }, []);

  const handleSave = useCallback(async () => {
    if (!profile) return;
    const updated: Profile = {
      ...profile,
      firstName: sanitizeName(firstName),
      surname: sanitizeName(surname),
    };
    await setProfile(updated);
    setProfileState(updated);
    setEditing(false);
  }, [profile, firstName, surname]);

  const handleCancel = useCallback(() => {
    setFirstName(profile?.firstName ?? '');
    setSurname(profile?.surname ?? '');
    setEditing(false);
  }, [profile]);

  if (profile === null) {
    return <Text>Loading…</Text>;
  }

  const displayName = [profile.firstName, profile.surname].filter(Boolean).join(' ') || copy.localProfile;
  const initials = (profile.firstName?.charAt(0) ?? 'T').toUpperCase();

  return (
    <Card>
      {!editing ? (
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{
              width: layout.avatarLarge, height: layout.avatarLarge, borderRadius: radii.full,
              backgroundColor: tokens.accentAmber,
              borderWidth: borderWidth.thick, borderColor: tokens.border,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, color: tokens.onAccent }}>{initials}</Text>
            </View>
            <Text style={{ flex: 1, fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
              {displayName}
            </Text>
          </View>
          <Button variant="secondary" onPress={() => setEditing(true)} style={{ minHeight: layout.minTarget }}>
            {copy.editAction}
          </Button>
        </View>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Field label="First name" value={firstName} onChangeText={setFirstName} />
          <Field label="Surname" value={surname} onChangeText={setSurname} />
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <Button onPress={handleSave} style={{ flex: 1, minHeight: layout.minTarget }}>Save</Button>
            <Button variant="secondary" onPress={handleCancel} style={{ flex: 1, minHeight: layout.minTarget }}>Cancel</Button>
          </View>
        </View>
      )}
    </Card>
  );
}
