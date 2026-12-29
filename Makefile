include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-aod4101zy-status
PKG_VERSION:=1.0
PKG_RELEASE:=1

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-aod4101zy-status
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=AOD4101ZY 5G Dashboard
  PKGARCH:=all
  DEPENDS:=+luci-base +openssh-client +sshpass +curl
endef

define Package/luci-app-aod4101zy-status/description
  Native LuCI 5G Dashboard for Zyxel AOD4101ZY (NR7002 / MT6890 / RG500L-ARS) ODU.
  Monitors live 5G signal stats, actual switch port speed, SMS inbox, nearby cells,
  AT terminal, cell locking (AT+EMMCHLCK), and scheduled reboots.
endef

define Build/Configure
endef

define Build/Compile
endef

define Package/luci-app-aod4101zy-status/install
	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(INSTALL_DATA) ./root/usr/share/luci/menu.d/luci-app-aod4101zy-status.json $(1)/usr/share/luci/menu.d/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./root/usr/share/rpcd/acl.d/luci-app-aod4101zy-status.json $(1)/usr/share/rpcd/acl.d/
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/aod4101zy
	$(INSTALL_DATA) ./htdocs/luci-static/resources/view/aod4101zy/status.js $(1)/www/luci-static/resources/view/aod4101zy/
	$(INSTALL_DATA) ./htdocs/luci-static/resources/view/aod4101zy/jio-logo.png $(1)/www/luci-static/resources/view/aod4101zy/
	$(INSTALL_DIR) $(1)/usr/libexec
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-data.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-at.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-lock.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-neighbor.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-neighbor-result.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-reboot.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-cron.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-sms.sh $(1)/usr/libexec/
	$(INSTALL_BIN) ./root/usr/libexec/aod4101zy-setup.sh $(1)/usr/libexec/
	$(INSTALL_DIR) $(1)/usr/share/aod4101zy
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-data.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-at.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-lock.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-neighbor.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-neighbor-result.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-reboot.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/odu-sms.sh $(1)/usr/share/aod4101zy/
	$(INSTALL_BIN) ./root/usr/share/aod4101zy/aod_status.cgi $(1)/usr/share/aod4101zy/
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./root/etc/config/aod4101zy $(1)/etc/config/
endef

define Package/luci-app-aod4101zy-status/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	rm -rf /tmp/luci-indexcache /tmp/luci-modulecache /tmp/luci-sessions/* /tmp/aod_setup.lock
	/etc/init.d/rpcd restart
}
exit 0
endef

$(eval $(call BuildPackage,luci-app-aod4101zy-status))
