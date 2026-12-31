import * as stylex from '@stylexjs/stylex';
import { Outlet } from 'react-router';

import MobileContentLayout from '@/components/server/MobileNavLayout';
import { RouteSkeletonChromeProvider } from '@/spa/router/routeSkeletonChrome';

import { SCROLL_PARENT_ID } from '../../../../(main)/community/features/const';
import Header from './Header';
import { styles } from './style';

const Layout = () => {
  return (
    <MobileContentLayout
      withNav
      className={stylex.props(styles.mainContainer).className}
      gap={16}
      header={<Header />}
      id={SCROLL_PARENT_ID}
    >
      <RouteSkeletonChromeProvider>
        <Outlet />
      </RouteSkeletonChromeProvider>
    </MobileContentLayout>
  );
};

export default Layout;
