import { Component } from '@angular/core';
import { Layout } from '../layout/layout';

@Component({
  selector: 'app-root',
  imports: [Layout],
  template: '<app-layout />',
  styles: ':host { display: block; height: 100dvh; width: 100%; }',
})
export class ShellRoot {}
