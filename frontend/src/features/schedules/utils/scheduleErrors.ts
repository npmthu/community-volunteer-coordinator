import { ApolloError } from '@apollo/client';

export function getScheduleErrorMessage(
  error: unknown,
  fallback = 'Thao tác lịch trực thất bại.',
): string {
  if (error instanceof ApolloError) {
    const gqlCode = error.graphQLErrors[0]?.extensions?.code;
    const gqlMessage = error.graphQLErrors[0]?.message;

    switch (gqlCode) {
      case 'CONFLICT':
        return 'Tình nguyện viên này đã có lịch trong ca trực này.';
      case 'BAD_USER_INPUT':
        if (gqlMessage?.toLowerCase().includes('quota')) {
          return 'Ca trực đã đạt giới hạn số lượng tình nguyện viên (quota).';
        }
        if (gqlMessage?.toLowerCase().includes('volunteer role')) {
          return 'Chỉ tài khoản có vai trò VOLUNTEER mới được phân công ca.';
        }
        return gqlMessage || 'Dữ liệu phân công lịch trực không hợp lệ.';
      case 'FORBIDDEN':
        return 'Bạn không có quyền thực hiện thao tác này.';
      case 'UNAUTHENTICATED':
        return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
      case 'NOT_FOUND':
        return 'Không tìm thấy tình nguyện viên, ca trực hoặc lịch phân công.';
      default:
        return gqlMessage || error.message || fallback;
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
