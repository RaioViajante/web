package com.raioviajante.listen;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModule;
import org.springframework.modulith.core.ApplicationModules;

class ModulesTest {

  private final ApplicationModules modules = ApplicationModules.of(ListenApplication.class);

  @Test
  void modulesUseOnlyWhatOthersExpose() {
    assertThat(modules.stream().map(ApplicationModule::getDisplayName))
        .containsExactlyInAnyOrder("Platform", "Health", "Account");
    modules.verify();
  }
}
