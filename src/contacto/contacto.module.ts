import { Module } from '@nestjs/common';
import { BranchesModule } from '../branches/branches.module';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { ContactoController } from './contacto.controller';
import { ContactoService } from './contacto.service';

@Module({
  imports: [SiteSettingsModule, BranchesModule],
  controllers: [ContactoController],
  providers: [ContactoService],
})
export class ContactoModule {}
