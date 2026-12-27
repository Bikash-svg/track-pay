// Per-borrower lending history (A 10.4). Shows the summary, actions and the
// activity log built from stored LendingRecord rows and their repayment log.
// Tokens only; never invents a payment source.
import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight } from 'lucide-react-native';
import { router, useFocusEffect } from 'expo-router';
import { Card, FolderCard, Text, Button, formatMoney, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { useDialog } from '../../ui/DialogProvider';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';
import {
  loadLendings,
  recordRepayment,
  updateLending,
  deleteLending,
  type LendingRecord,
  type RepaymentEntry,
} from '../../data/lending';
import {
  pendingPaise,
  progressFraction,
  groupLendings,
} from '../../domain/lending';
import {
  EditLendingDialog,
  RepayLendingDialog,
  formatLentAt,
  initialsForName,
  monogramColour,
} from './LendingDetails';
import type { LendingEdit } from './LendingDetails';

export interface LendingHistoryProps {
  readonly name: string;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function formatActivityDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

type ActivityEntry =
  | { readonly kind: 'lent'; readonly key: string; readonly date: number; readonly record: LendingRecord }
  | {
      readonly kind: 'repayment';
      readonly key: string;
      readonly date: number;
      readonly record: LendingRecord;
      readonly repayment: RepaymentEntry;
    };

function ActivityPill({ label, tone }: { readonly label: string; readonly tone: 'pending' | 'settled' | 'repaid' }) {
  const { tokens } = useTheme();
  const background =
    tone === 'pending' ? tokens.accentAmber : tokens.accentGreen;
  return (
    <View
      style={{
        backgroundColor: background,
        borderColor: tokens.border,
        borderWidth: borderWidth.thick,
        borderRadius: radii.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          color: tokens.onAccent,
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

function StatBox({ label, value }: { readonly label: string; readonly value: string }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: tokens.surfaceLow,
        borderColor: tokens.border,
        borderWidth: borderWidth.thick,
        borderRadius: radii.sm,
        padding: spacing.sm,
        gap: spacing.xs,
      }}
    >
      <Text
        variant="muted"
        style={{
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: tokens.text,
          fontFamily: tokens.fontNumeric,
          fontSize: typeScale.monoSm.fontSize,
          lineHeight: typeScale.monoSm.lineHeight,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

interface RepayRecordPickerProps {
  readonly records: readonly LendingRecord[];
  readonly onPick: (record: LendingRecord) => void;
  readonly onCancel: () => void;
}

function RepayRecordPicker({ records, onPick, onCancel }: RepayRecordPickerProps) {
  const { tokens } = useTheme();
  return (
    <Card
      style={{
        padding: spacing.lg,
        margin: spacing.lg,
        maxWidth: layout.contentMaxWidth,
        alignSelf: 'center',
      }}
    >
      <Text
        variant="secondary"
        style={{ marginBottom: spacing.sm, fontSize: typeScale.headlineMd.fontSize }}
      >
        {copy.lending.recordRepayment}
      </Text>
      <View style={{ gap: spacing.sm }}>
        {records.map((record) => (
          <Pressable
            key={record.id}
            accessibilityRole="button"
            accessibilityLabel={`${copy.lending.recordRepayment} ${formatMoney(record.amountPaise)} · ${formatLentAt(record.lentAt)}`}
            onPress={() => onPick(record)}
            style={{
              minHeight: layout.minTarget,
              justifyContent: 'center',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              borderRadius: radii.sm,
              backgroundColor: tokens.surfaceLow,
            }}
          >
            <Text
              style={{
                color: tokens.text,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelLg.fontSize,
                lineHeight: typeScale.labelLg.lineHeight,
              }}
            >
              {`${formatMoney(record.amountPaise)} · ${formatLentAt(record.lentAt)}`}
            </Text>
            <Text variant="muted">
              {`${copy.lending.pending} ${formatMoney(pendingPaise(record))}`}
            </Text>
          </Pressable>
        ))}
      </View>
      <Button
        variant="secondary"
        onPress={onCancel}
        accessibilityLabel={copy.cancel}
        style={{ marginTop: spacing.md }}
      >
        {copy.cancel}
      </Button>
    </Card>
  );
}

export function LendingHistory({ name }: LendingHistoryProps) {
  const [records, setRecords] = useState<LendingRecord[] | null>(null);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const { tokens } = useTheme();
  const { open, close } = useDialog();

  const refresh = useCallback(async () => {
    try {
      setRecords(await loadLendings());
    } catch {
      setRecords([]);
    }
  }, []);

  const reloadOnFocus = useCallback(() => {
    let cancelled = false;
    void loadLendings()
      .then((rows) => {
        if (!cancelled) setRecords(rows);
      })
      .catch(() => {
        if (!cancelled) setRecords([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(reloadOnFocus);

  if (records === null) return null;

  const targetKey = name.trim().toLowerCase();
  const groups = groupLendings(records);
  const group = groups.find(
    (g) => g.borrowerName.trim().toLowerCase() === targetKey,
  );
  if (!group) return null;

  const total = group.amountPaise;
  const repaid = group.repaidPaise;
  const pending = pendingPaise(group);
  const percent = Math.round(progressFraction(group) * 100);
  const progressWidth = Math.round(
    Math.min(100, Math.max(0, progressFraction(group) * 100)),
  );
  const selectedRecord =
    group.records.find((record) => record.id === selectedLoanId) ??
    group.records[0];
  const repaymentCount = group.records.reduce(
    (sum, record) => sum + (record.repayments?.length ?? 0),
    0,
  );
  const entries = group.records.length + repaymentCount;
  const earliestLent = Math.min(...group.records.map((record) => record.lentAt));

  const activities: ActivityEntry[] = [];
  for (const record of group.records) {
    activities.push({
      kind: 'lent',
      key: `lent-${record.id}`,
      date: record.lentAt,
      record,
    });
    for (const repayment of record.repayments ?? []) {
      activities.push({
        kind: 'repayment',
        key: `repayment-${record.id}-${repayment.id}`,
        date: repayment.repaidAt,
        record,
        repayment,
      });
    }
  }
  activities.sort((a, b) => b.date - a.date);
  const monthLabel =
    activities.length > 0
      ? new Date(activities[0].date).toLocaleString('en-IN', {
          month: 'long',
          year: 'numeric',
        })
      : '';

  const openRepay = (record: LendingRecord) => {
    open({
      children: (
        <RepayLendingDialog
          record={record}
          onCancel={close}
          onRepaid={async (amountPaise) => {
            await recordRepayment(record.id, amountPaise);
            close();
            await refresh();
          }}
        />
      ),
    });
  };

  const handleRecordRepayment = () => {
    const pendingRecords = group.records.filter(
      (record) => pendingPaise(record) > 0,
    );
    if (pendingRecords.length === 0) return;
    if (pendingRecords.length === 1) {
      openRepay(pendingRecords[0]);
      return;
    }
    open({
      children: (
        <RepayRecordPicker
          records={pendingRecords}
          onPick={(record) => openRepay(record)}
          onCancel={close}
        />
      ),
    });
  };

  const handleEdit = () => {
    if (!selectedRecord) return;
    open({
      children: (
        <EditLendingDialog
          record={selectedRecord}
          onCancel={close}
          onSaved={async (patch: LendingEdit) => {
            await updateLending(selectedRecord.id, patch);
            close();
            await refresh();
          }}
        />
      ),
    });
  };

  const handleDelete = () => {
    Alert.alert(
      copy.lending.deleteConfirm(group.borrowerName, formatMoney(group.amountPaise)),
      undefined,
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.lending.delete,
          style: 'destructive',
          onPress: async () => {
            for (const record of group.records) {
              await deleteLending(record.id);
            }
            await refresh();
            goBack();
          },
        },
      ],
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <Pressable
          testID="lending-history-back"
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={copy.pending.back}
          style={{
            minWidth: layout.minTarget,
            minHeight: layout.minTarget,
            width: layout.minTarget,
            height: layout.minTarget,
            borderRadius: radii.sm,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.surfaceLow,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={iconSize.lg} color={tokens.text} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            textAlign: 'center',
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.headlineMd.fontSize,
            lineHeight: typeScale.headlineMd.lineHeight,
            color: tokens.text,
          }}
        >
          {copy.lending.historyTitle}
        </Text>
        <View
          style={{
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.md,
            justifyContent: 'center',
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.surfaceLow,
          }}
        >
          <Text
            style={{
              fontFamily: tokens.fontNumeric,
              fontSize: typeScale.monoSm.fontSize,
              lineHeight: typeScale.monoSm.lineHeight,
            }}
          >
            {copy.lending.repaidPercent(percent)}
          </Text>
        </View>
      </View>

      <FolderCard tabColor={tokens.accentCyan}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: layout.avatar,
              height: layout.avatar,
              borderRadius: layout.avatar / 2,
              backgroundColor: monogramColour(group.borrowerName, tokens),
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                color: tokens.onAccent,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelLg.fontSize,
                lineHeight: typeScale.labelLg.lineHeight,
              }}
            >
              {initialsForName(group.borrowerName)}
            </Text>
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text
              style={{
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.titleMd.fontSize,
                lineHeight: typeScale.titleMd.lineHeight,
                color: tokens.text,
              }}
            >
              {group.borrowerName}
            </Text>
            <Text variant="muted">
              {copy.lending.sinceEntries(formatLentAt(earliestLent), entries)}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <StatBox label={copy.lending.lent} value={formatMoney(total)} />
          <StatBox label={copy.lending.returned} value={formatMoney(repaid)} />
          <StatBox label={copy.lending.pending} value={formatMoney(pending)} />
        </View>

        <View
          style={{
            height: layout.progressHeight,
            backgroundColor: tokens.surfaceLow,
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            overflow: 'hidden',
            marginTop: spacing.md,
          }}
        >
          <View
            testID="lending-history-progress"
            style={{
              height: '100%',
              borderRadius: radii.full,
              backgroundColor: tokens.primary,
              width: `${progressWidth}%`,
            }}
          />
        </View>
      </FolderCard>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button
          variant="primary"
          onPress={handleRecordRepayment}
          accessibilityLabel={copy.lending.recordRepayment}
          style={{ flexGrow: 1, minHeight: layout.minTarget }}
        >
          {copy.lending.recordRepayment}
        </Button>
        <Button
          variant="secondary"
          onPress={handleEdit}
          accessibilityLabel={copy.lending.edit}
          style={{ minHeight: layout.minTarget }}
        >
          {copy.lending.edit}
        </Button>
        <Button
          variant="danger"
          onPress={handleDelete}
          accessibilityLabel={copy.lending.delete}
          style={{ minHeight: layout.minTarget }}
        >
          {copy.lending.delete}
        </Button>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <Text
          style={{
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.titleMd.fontSize,
            lineHeight: typeScale.titleMd.lineHeight,
            color: tokens.text,
          }}
        >
          {copy.lending.activityLog}
        </Text>
        <Text variant="muted" style={{ fontFamily: tokens.fontHeading }}>
          {monthLabel}
        </Text>
      </View>

      <View style={{ gap: spacing.sm }}>
        {activities.map((entry) => {
          if (entry.kind === 'repayment') {
            return (
              <Card key={entry.key}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <View
                    style={{
                      width: layout.avatar,
                      height: layout.avatar,
                      borderRadius: radii.sm,
                      borderWidth: borderWidth.thick,
                      borderColor: tokens.border,
                      backgroundColor: tokens.surfaceLow,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowDownLeft size={iconSize.md} color={tokens.text} />
                  </View>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <Text
                      style={{
                        fontFamily: tokens.fontHeading,
                        fontSize: typeScale.titleMd.fontSize,
                        lineHeight: typeScale.titleMd.lineHeight,
                        color: tokens.text,
                      }}
                    >
                      {copy.lending.repaymentReceived}
                    </Text>
                    <Text variant="muted">
                      {`${formatActivityDate(entry.repayment.repaidAt)}${entry.repayment.note ? ` · ${entry.repayment.note}` : ''}`}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
                    <Text
                      style={{
                        color: tokens.text,
                        fontFamily: tokens.fontNumeric,
                        fontSize: typeScale.monoSm.fontSize,
                        lineHeight: typeScale.monoSm.lineHeight,
                      }}
                    >
                      {`+${formatMoney(entry.repayment.amountPaise)}`}
                    </Text>
                    <ActivityPill label={copy.lending.repaid} tone="repaid" />
                  </View>
                </View>
              </Card>
            );
          }

          const settled = entry.record.repaidPaise >= entry.record.amountPaise;
          const selected = selectedLoanId === entry.record.id;
          return (
            <Pressable
              key={entry.key}
              testID={`activity-lent-${entry.record.id}`}
              onPress={() => setSelectedLoanId(entry.record.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${copy.lending.lent}${entry.record.note ? ` · ${entry.record.note}` : ''}, ${formatMoney(entry.record.amountPaise)}`}
            >
              <Card style={selected ? { borderColor: tokens.primary } : undefined}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <View
                    style={{
                      width: layout.avatar,
                      height: layout.avatar,
                      borderRadius: radii.sm,
                      borderWidth: borderWidth.thick,
                      borderColor: tokens.border,
                      backgroundColor: tokens.surfaceLow,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowUpRight size={iconSize.md} color={tokens.text} />
                  </View>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <Text
                      style={{
                        fontFamily: tokens.fontHeading,
                        fontSize: typeScale.titleMd.fontSize,
                        lineHeight: typeScale.titleMd.lineHeight,
                        color: tokens.text,
                      }}
                    >
                      {`${copy.lending.lent}${entry.record.note ? ` · ${entry.record.note}` : ''}`}
                    </Text>
                    <Text variant="muted">
                      {formatActivityDate(entry.record.lentAt)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
                    <Text
                      style={{
                        color: tokens.text,
                        fontFamily: tokens.fontNumeric,
                        fontSize: typeScale.monoSm.fontSize,
                        lineHeight: typeScale.monoSm.lineHeight,
                      }}
                    >
                      {formatMoney(entry.record.amountPaise)}
                    </Text>
                    <ActivityPill
                      label={settled ? copy.lending.settled : copy.lending.pending}
                      tone={settled ? 'settled' : 'pending'}
                    />
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
