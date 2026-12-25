import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, fonts } from '@/theme';
import { AppHeader } from '@/components/layout';
import { Card, StatusBadge, Button, FormField, BottomSheet } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { ALLOWED_ORDER_NEXT, ORDER_STATUS_LABELS } from '@/constants';
import { formatINR, formatShortTime } from '@/utils/format';

export default function OrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orderId = params.id ? String(params.id) : '';

  const allOrders = useAppStore((s) => s.allOrders);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);

  const order = useMemo(() => {
    const found = allOrders.find((o) => String(o.id) === orderId);
    return found ? { ...found, timeFormatted: formatShortTime(found.createdAt) } : null;
  }, [allOrders, orderId]);

  const [targetStatus, setTargetStatus] = useState(null);
  const [courier, setCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [eta, setEta] = useState('');
  const [note, setNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [updating, setUpdating] = useState(false);

  const openStatusUpdate = (nextStatus) => {
    setTargetStatus(nextStatus);
    setCourier(order?.courier || '');
    setTrackingNumber(order?.trackingNumber || '');
    setEta(order?.eta || '');
    setNote('');
    setCancelReason('');
  };

  const handleConfirmStatus = async () => {
    if (!order || !targetStatus) return;

    const payload = { status: targetStatus };
    if (courier.trim()) payload.courier = courier.trim();
    if (trackingNumber.trim()) payload.trackingNumber = trackingNumber.trim();
    if (eta.trim()) payload.eta = eta.trim();
    if (note.trim()) payload.note = note.trim();
    if (targetStatus === 'cancelled' && cancelReason.trim()) {
      payload.cancelReason = cancelReason.trim();
    }

    setUpdating(true);
    try {
      const updated = await updateOrderStatus(order.id, payload);
      setTargetStatus(null);
      Alert.alert(
        'Status Updated',
        `Order #${updated.number} moved to ${ORDER_STATUS_LABELS[updated.status] || updated.status}.`
      );
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Could not update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const nextStatuses = order ? ALLOWED_ORDER_NEXT[order.status] || [] : [];
  const addr = order?.addressSnapshot;

  return (
    <View style={styles.screen}>
      <AppHeader
        title={order ? `Order #${order.number}` : 'Order Detail'}
        subtitle={order ? `Placed ${order.timeFormatted} • Demo` : 'Not found'}
        showBack
      />

      {!order ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>Demo order not found.</Text>
          <Button
            title="BACK TO ORDERS"
            onPress={() => router.replace('/orders')}
            size="sm"
            style={{ marginTop: 12 }}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Summary */}
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Status &amp; Payment</Text>
              <StatusBadge
                status={order.status}
                onPress={() =>
                  router.push({ pathname: '/orders', params: { status: order.status } })
                }
              />
            </View>
            <Text style={styles.metaLine}>
              Payment: {order.paymentMethod.toUpperCase()} • {order.paymentStatus.toUpperCase()}
            </Text>
            {order.courier ? (
              <Text style={styles.metaLine}>
                Courier: {order.courier}
                {order.trackingNumber ? ` (${order.trackingNumber})` : ''}
              </Text>
            ) : null}
            {order.eta ? <Text style={styles.metaLine}>ETA: {order.eta}</Text> : null}
            {order.cancelReason ? (
              <Text style={styles.cancelText}>Cancel reason: {order.cancelReason}</Text>
            ) : null}

            {nextStatuses.length > 0 && (
              <View style={styles.actionRow}>
                {nextStatuses.map((st) => (
                  <Button
                    key={st}
                    title={`MARK ${ORDER_STATUS_LABELS[st]?.toUpperCase() || st.toUpperCase()}`}
                    onPress={() => openStatusUpdate(st)}
                    variant={st === 'cancelled' ? 'outline' : 'primary'}
                    size="sm"
                    style={styles.statusBtn}
                  />
                ))}
              </View>
            )}
          </Card>

          {/* Address */}
          {addr && (
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Delivery Address</Text>
              <Text style={styles.boldLine}>{addr.name}</Text>
              <Text style={styles.metaLine}>
                {addr.line}, {addr.city}, {addr.state} - {addr.pincode}
              </Text>
              {addr.phone ? <Text style={styles.metaLine}>Phone: {addr.phone}</Text> : null}
            </Card>
          )}

          {/* Items */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Items ({order.items.length})</Text>
            {order.items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.boldLine}>{item.name}</Text>
                  <Text style={styles.metaLine}>
                    {item.school} • Size {item.size} × {item.qty}
                  </Text>
                </View>
                <Text style={styles.boldLine}>{formatINR(item.price * item.qty)}</Text>
              </View>
            ))}

            <View style={styles.totalsWrap}>
              <View style={styles.rowBetween}>
                <Text style={styles.metaLine}>Subtotal</Text>
                <Text style={styles.metaLine}>{formatINR(order.subtotal)}</Text>
              </View>
              {order.discount > 0 && (
                <View style={styles.rowBetween}>
                  <Text style={styles.metaLine}>Discount ({order.couponCode || 'Coupon'})</Text>
                  <Text style={styles.discountText}>-{formatINR(order.discount)}</Text>
                </View>
              )}
              <View style={styles.rowBetween}>
                <Text style={styles.metaLine}>Delivery Fee</Text>
                <Text style={styles.metaLine}>{formatINR(order.deliveryFee)}</Text>
              </View>
              <View style={[styles.rowBetween, styles.totalFinalRow]}>
                <Text style={styles.sectionTitle}>Total</Text>
                <Text style={styles.totalAmount}>{formatINR(order.total)}</Text>
              </View>
            </View>
          </Card>

          {/* Timeline */}
          {order.events?.length > 0 && (
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Order Timeline</Text>
              {order.events.map((ev) => (
                <View key={ev.id} style={styles.eventRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventStatus}>
                      {ORDER_STATUS_LABELS[ev.status] || ev.status}
                    </Text>
                    {ev.note ? <Text style={styles.metaLine}>{ev.note}</Text> : null}
                  </View>
                  <Text style={styles.eventTime}>{formatShortTime(ev.createdAt)}</Text>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>
      )}

      <BottomSheet
        visible={Boolean(targetStatus)}
        onClose={() => setTargetStatus(null)}
        title={`Move to ${ORDER_STATUS_LABELS[targetStatus] || targetStatus}`}
      >
        <View style={{ paddingBottom: 12 }}>
          {targetStatus === 'shipped' && (
            <>
              <FormField
                label="Courier Name (Optional)"
                value={courier}
                onChangeText={setCourier}
                placeholder="e.g. Delhivery / Local Runner"
              />
              <FormField
                label="Tracking Number (Optional)"
                value={trackingNumber}
                onChangeText={setTrackingNumber}
                placeholder="e.g. TRK-12345"
              />
              <FormField
                label="ETA (Optional)"
                value={eta}
                onChangeText={setEta}
                placeholder="e.g. Tomorrow by 5 PM"
              />
            </>
          )}

          {targetStatus === 'cancelled' && (
            <FormField
              label="Cancel Reason"
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="e.g. Customer requested cancellation"
            />
          )}

          <FormField
            label="Note (Optional)"
            value={note}
            onChangeText={setNote}
            placeholder="Internal / timeline note"
          />

          <Button
            title={updating ? 'UPDATING...' : 'CONFIRM UPDATE'}
            onPress={handleConfirmStatus}
            loading={updating}
            disabled={updating}
            style={{ marginTop: 6 }}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  errorText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  card: {
    marginBottom: 0,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.ink,
    marginBottom: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  boldLine: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.ink,
  },
  metaLine: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  cancelText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  statusBtn: {
    flexGrow: 1,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
    gap: 12,
  },
  totalsWrap: {
    marginTop: 10,
    gap: 4,
  },
  discountText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.success,
  },
  totalFinalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    marginTop: 4,
  },
  totalAmount: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.ink,
  },
  eventRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
    gap: 8,
  },
  eventStatus: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  eventTime: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
});
