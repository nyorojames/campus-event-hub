// Each campus gets its own badge color
export function getCampusBadgeProps(slug) {
  switch (slug) {
    case 'ballica':
      return { bg: 'primary' };
    case 'canik':
      return { bg: 'success' };
    case 'kavak':
      return { bg: 'warning', text: 'dark' };
    default:
      return { bg: 'secondary' };
  }
}
