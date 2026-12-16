import React from 'react';
import DefaultNavbarItem from '@theme-original/NavbarItem/DefaultNavbarItem';
import DropdownNavbarItem from '@theme-original/NavbarItem/DropdownNavbarItem';
import LocaleDropdownNavbarItem from '@theme-original/NavbarItem/LocaleDropdownNavbarItem';
import SearchNavbarItem from '@theme-original/NavbarItem/SearchNavbarItem';
import HtmlNavbarItem from '@theme-original/NavbarItem/HtmlNavbarItem';
import StartingDropdown from '@site/src/theme/NavbarItem/StartingDropdown';
import CrossSiteDropdown from '@site/src/theme/NavbarItem/CrossSiteDropdown';

export default {
  default: DefaultNavbarItem,
  dropdown: DropdownNavbarItem,
  localeDropdown: LocaleDropdownNavbarItem,
  search: SearchNavbarItem,
  html: HtmlNavbarItem,
  'custom-membersDropdown': (props) => <CrossSiteDropdown site="members" {...props} />,
  'custom-newsDropdown': (props) => <CrossSiteDropdown site="news" {...props} />,
  'custom-manualPlatformDropdown': (props) => <CrossSiteDropdown site="manual" {...props} />,
  'custom-shopDropdown': (props) => <CrossSiteDropdown site="shop" {...props} />,
  'custom-startingDropdown': StartingDropdown,
};
