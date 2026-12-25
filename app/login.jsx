import React, { useState } from 'react';
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, fonts, radii } from '@/theme';
import { FormField, Button, Icon } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { DEMO_USERS } from '@/demo';

const VSU_LOGO = require('../assets/vsu-logo.jpeg');

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const loginAsDemo = useAuthStore((s) => s.loginAsDemo);
  const authError = useAuthStore((s) => s.authError);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState(DEMO_USERS.admin.email);
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const displayError = localError || authError;

  const handleLogin = async () => {
    setLocalError('');
    clearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid demo email address.');
      return;
    }
    if (!password || password.length < 4) {
      setLocalError('Please enter a password (min 4 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      router.replace('/(tabs)');
    } catch (err) {
      setLocalError(err?.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRole = async (role) => {
    setLocalError('');
    clearError();
    await loginAsDemo(role);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <View style={styles.logoFrame}>
              <Image
                source={VSU_LOGO}
                style={styles.logo}
                contentFit="contain"
                accessibilityLabel="Vardhman Logo"
              />
            </View>
            <Text style={styles.brandTitle}>Vardhman</Text>
            <Text style={styles.brandSubtitle}>Admin Operations Portal</Text>
            <View style={styles.demoBannerPill}>
              <Text style={styles.demoBannerText}>INTERACTIVE UI PREVIEW • DEMO DATA</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Demo Sign In</Text>
            <Text style={styles.cardSub}>
              No backend or server is required. Sign in with any demo account below or tap a role to explore.
            </Text>

            {displayError ? (
              <View style={styles.errorBox}>
                <Icon name="warning" size={16} color={colors.error} />
                <Text style={styles.errorText}>{displayError}</Text>
              </View>
            ) : null}

            <FormField
              label="Email Address"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (localError) setLocalError('');
              }}
              placeholder="admin@vardhman.demo"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              required
            />

            <FormField
              label="Password"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (localError) setLocalError('');
              }}
              placeholder="Enter any 4+ chars"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              required
              onRightIconPress={() => setShowPassword((prev) => !prev)}
              rightIcon={
                <Icon
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={18}
                  color={colors.muted}
                />
              }
            />

            <Button
              title={submitting ? 'SIGNING IN...' : 'SIGN IN (DEMO)'}
              onPress={handleLogin}
              loading={submitting}
              disabled={submitting}
              style={styles.submitBtn}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>OR ONE-TAP PREVIEW</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.roleBtnRow}>
              <Button
                title="DEMO ADMIN"
                onPress={() => handleQuickRole('admin')}
                variant="dark"
                size="md"
                style={styles.roleBtn}
              />
              <Button
                title="DEMO STAFF"
                onPress={() => handleQuickRole('staff')}
                variant="outline"
                size="md"
                style={styles.roleBtn}
              />
            </View>
          </View>

          <Text style={styles.serverHint}>
            All changes stay in memory while previewing. No real database or API is contacted.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logoFrame: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontFamily: fonts.brand,
    fontSize: 30,
    color: colors.primary,
  },
  brandSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.secondary,
    marginTop: 2,
  },
  demoBannerPill: {
    marginTop: 10,
    backgroundColor: colors.amberTile,
    borderWidth: 1,
    borderColor: colors.warningTagBorder,
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  demoBannerText: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    color: colors.warningText,
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.ink,
    marginBottom: 4,
  },
  cardSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
    marginBottom: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.blush,
    borderWidth: 1,
    borderColor: colors.blushBorder,
    borderRadius: radii.md,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.error,
  },
  submitBtn: {
    marginTop: 6,
    height: 46,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    color: colors.muted,
    letterSpacing: 0.7,
  },
  roleBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleBtn: {
    flex: 1,
  },
  serverHint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: 18,
  },
});
