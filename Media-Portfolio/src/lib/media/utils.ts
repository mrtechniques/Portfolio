export function aspectRatioToCss(ratio: string): string {
  switch (ratio) {
    case '21:9':
      return '21 / 9';
    case '16:9':
      return '16 / 9';
    case '4:3':
      return '4 / 3';
    case '3:2':
      return '3 / 2';
    case '1:1':
      return '1 / 1';
    case '4:5':
      return '4 / 5';
    case '9:16':
      return '9 / 16';
    default:
      return '16 / 9';
  }
}
